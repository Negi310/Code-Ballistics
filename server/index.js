import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import { Server } from 'socket.io';
import { Pool } from 'pg';
import argon2 from 'argon2';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const SESSION_COOKIE = 'cb_session';
const DEFAULT_RATING = 1000;
const ELO_K = 32;

const waitingQueues = new Map();
const activeMatches = new Map();

const databaseUrl = process.env.DATABASE_URL;
const pool = databaseUrl
  ? new Pool({ connectionString: databaseUrl })
  : null;

function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    rating: row.rating,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
  };
}

function buildUserStats(row, matches) {
  return {
    user: publicUser(row),
    rating: row.rating,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    recentMatches: matches.map((match) => ({
      id: match.match_id,
      result: match.result,
      opponent: match.opponent_username ?? 'UNKNOWN',
      characterId: match.character_id,
      opponentCharacterId: match.opponent_character_id,
      ratingDelta: match.rating_delta,
      ratingAfter: match.rating_after,
      finishedAt: match.finished_at,
    })),
  };
}

async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);
  if (pool) {
    await pool.query(
      `insert into sessions (token, user_id, expires_at)
       values ($1, $2, $3)`,
      [token, userId, expiresAt],
    );
  }
  return token;
}

async function clearExpiredSessions() {
  if (!pool) return;
  await pool.query('delete from sessions where expires_at <= now()');
}

async function getUserBySessionToken(token) {
  if (!token || !pool) return null;
  const { rows } = await pool.query(
    `select u.id, u.username, u.rating, u.wins, u.losses, u.draws
     from sessions s
     join users u on u.id = s.user_id
     where s.token = $1 and s.expires_at > now()`,
    [token],
  );
  if (rows.length === 0) await clearExpiredSessions();
  return rows[0] ?? null;
}

async function requireUser(request, reply) {
  if (!pool) {
    reply.code(503).send({ error: 'database_unavailable' });
    return null;
  }
  const user = await getUserBySessionToken(request.cookies?.[SESSION_COOKIE]);
  if (!user) {
    reply.code(401).send({ error: 'login_required' });
    return null;
  }
  return user;
}

async function migrate() {
  if (!pool) return;
  await pool.query(`
    create extension if not exists pgcrypto;

    create table if not exists users (
      id uuid primary key default gen_random_uuid(),
      username text unique not null,
      password_hash text not null,
      rating integer not null default 1000,
      wins integer not null default 0,
      losses integer not null default 0,
      draws integer not null default 0,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );

    create table if not exists sessions (
      token text primary key,
      user_id uuid not null references users(id) on delete cascade,
      expires_at timestamptz not null,
      created_at timestamptz not null default now()
    );

    create table if not exists matches (
      id uuid primary key default gen_random_uuid(),
      player1_id uuid not null references users(id),
      player2_id uuid not null references users(id),
      winner_user_id uuid references users(id),
      status text not null default 'active',
      seed bigint not null,
      started_at timestamptz not null default now(),
      finished_at timestamptz
    );

    create table if not exists match_participants (
      match_id uuid not null references matches(id) on delete cascade,
      user_id uuid not null references users(id),
      opponent_user_id uuid not null references users(id),
      character_id text not null,
      opponent_character_id text not null,
      rating_before integer not null,
      rating_after integer not null,
      rating_delta integer not null,
      result text not null,
      finished_at timestamptz not null default now(),
      primary key (match_id, user_id)
    );
  `);
}

function queueKey(passphrase) {
  const normalized = typeof passphrase === 'string' ? passphrase.trim() : '';
  return normalized ? `private:${normalized}` : 'public';
}

function getQueue(key) {
  if (!waitingQueues.has(key)) waitingQueues.set(key, []);
  return waitingQueues.get(key);
}

function removeFromQueues(socketId) {
  for (const queue of waitingQueues.values()) {
    const index = queue.findIndex((entry) => entry.socket.id === socketId);
    if (index >= 0) queue.splice(index, 1);
  }
}

function sanitizeLoadout(payload) {
  const bulletCodes = Array.isArray(payload?.bulletCodes)
    ? payload.bulletCodes.slice(0, 3).map((code) => String(code ?? '').slice(0, 5000))
    : [String(payload?.bulletCode ?? '').slice(0, 5000), '', ''];
  while (bulletCodes.length < 3) bulletCodes.push('');
  return {
    characterId: String(payload?.characterId ?? 'striker').slice(0, 64),
    bulletCodes,
  };
}

async function createMatch(playerA, playerB) {
  const seed = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
  if (!pool) {
    const id = crypto.randomUUID();
    return { id, seed };
  }
  const { rows } = await pool.query(
    `insert into matches (player1_id, player2_id, seed)
     values ($1, $2, $3)
     returning id, seed`,
    [playerA.user.id, playerB.user.id, seed],
  );
  return rows[0];
}

function ratingDelta(ratingA, ratingB, scoreA) {
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  return Math.round(ELO_K * (scoreA - expectedA));
}

function validGameOverReport(payload) {
  const winner = payload?.winner;
  const snapshot = payload?.snapshot;
  if (winner !== 'player' && winner !== 'enemy') return false;
  if (!snapshot || typeof snapshot !== 'object') return false;
  const playerHp = Number(snapshot.playerHp);
  const enemyHp = Number(snapshot.enemyHp);
  if (!Number.isFinite(playerHp) || !Number.isFinite(enemyHp)) return false;
  return winner === 'player' ? enemyHp <= 0 : playerHp <= 0;
}

async function adjudicateGameOverReport(socket, payload) {
  const match = activeMatches.get(payload.matchId);
  if (!match || match.finished) return;
  if (!validGameOverReport(payload)) {
    socket.emit('result_rejected', { matchId: payload.matchId, error: 'invalid_game_over_snapshot' });
    return;
  }

  const reporter = match.players.find((entry) => entry.user.id === socket.data.user.id);
  const opponent = match.players.find((entry) => entry.user.id !== socket.data.user.id);
  if (!reporter || !opponent) return;

  const claimedWinnerUserId = payload.winner === 'player' ? reporter.user.id : opponent.user.id;
  const reporterLost = claimedWinnerUserId !== reporter.user.id;
  match.resultReports.set(reporter.user.id, {
    userId: reporter.user.id,
    claimedWinnerUserId,
    snapshot: payload.snapshot,
    reportedAt: Date.now(),
  });

  if (reporterLost) {
    await finishMatch(match.id, claimedWinnerUserId, 'server_adjudicated');
    return;
  }

  const opponentReport = match.resultReports.get(opponent.user.id);
  if (!opponentReport) {
    socket.emit('result_pending', { matchId: match.id });
    return;
  }

  if (opponentReport.claimedWinnerUserId === claimedWinnerUserId) {
    await finishMatch(match.id, claimedWinnerUserId, 'server_adjudicated');
    return;
  }

  for (const player of match.players) {
    player.socket.emit('result_disputed', { matchId: match.id });
  }
}

async function finishMatch(matchId, winnerUserId, reason = 'completed') {
  const match = activeMatches.get(matchId);
  if (!match || match.finished) return null;
  match.finished = true;

  const [player1, player2] = match.players;
  const isDraw = winnerUserId === null;
  const p1Score = isDraw ? 0.5 : winnerUserId === player1.user.id ? 1 : 0;
  const p2Score = isDraw ? 0.5 : 1 - p1Score;
  const p1Delta = ratingDelta(player1.user.rating, player2.user.rating, p1Score);
  const p2Delta = ratingDelta(player2.user.rating, player1.user.rating, p2Score);

  const p1Result = isDraw ? 'draw' : p1Score === 1 ? 'win' : reason === 'disconnect' ? 'disconnect' : 'loss';
  const p2Result = isDraw ? 'draw' : p2Score === 1 ? 'win' : reason === 'disconnect' ? 'disconnect' : 'loss';

  const next = [
    { player: player1, opponent: player2, delta: p1Delta, score: p1Score, result: p1Result },
    { player: player2, opponent: player1, delta: p2Delta, score: p2Score, result: p2Result },
  ];

  if (pool) {
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query(
        `update matches
         set winner_user_id = $2, status = $3, finished_at = now()
         where id = $1 and status = 'active'`,
        [matchId, winnerUserId, reason],
      );
      for (const item of next) {
        const wins = item.result === 'win' ? 1 : 0;
        const losses = item.result === 'loss' || item.result === 'disconnect' ? 1 : 0;
        const draws = item.result === 'draw' ? 1 : 0;
        const ratingAfter = item.player.user.rating + item.delta;
        await client.query(
          `update users
           set rating = rating + $2, wins = wins + $3, losses = losses + $4, draws = draws + $5, updated_at = now()
           where id = $1`,
          [item.player.user.id, item.delta, wins, losses, draws],
        );
        await client.query(
          `insert into match_participants
           (match_id, user_id, opponent_user_id, character_id, opponent_character_id, rating_before, rating_after, rating_delta, result)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           on conflict (match_id, user_id) do nothing`,
          [
            matchId,
            item.player.user.id,
            item.opponent.user.id,
            item.player.loadout.characterId,
            item.opponent.loadout.characterId,
            item.player.user.rating,
            ratingAfter,
            item.delta,
            item.result,
          ],
        );
      }
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  for (const item of next) {
    item.player.socket.emit('match_finished', {
      matchId,
      result: item.result,
      ratingDelta: item.delta,
      rating: item.player.user.rating + item.delta,
    });
  }

  activeMatches.delete(matchId);
  return { matchId, winnerUserId };
}

function registerRoutes(app) {
  app.get('/health', async () => ({ ok: true }));

  app.post('/api/accounts/register', async (request, reply) => {
    if (!pool) return reply.code(503).send({ error: 'database_unavailable' });
    const username = String(request.body?.username ?? '').trim();
    const password = String(request.body?.password ?? '');
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      return reply.code(400).send({ error: 'invalid_username' });
    }
    if (password.length < 6 || password.length > 128) {
      return reply.code(400).send({ error: 'invalid_password' });
    }

    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    try {
      const { rows } = await pool.query(
        `insert into users (username, password_hash)
         values ($1, $2)
         returning id, username, rating, wins, losses, draws`,
        [username, passwordHash],
      );
      const token = await createSession(rows[0].id);
      reply.setCookie(SESSION_COOKIE, token, cookieOptions());
      return { user: publicUser(rows[0]) };
    } catch (error) {
      if (error.code === '23505') return reply.code(409).send({ error: 'username_taken' });
      throw error;
    }
  });

  app.post('/api/accounts/login', async (request, reply) => {
    if (!pool) return reply.code(503).send({ error: 'database_unavailable' });
    const username = String(request.body?.username ?? '').trim();
    const password = String(request.body?.password ?? '');
    const { rows } = await pool.query(
      'select id, username, password_hash, rating, wins, losses, draws from users where username = $1',
      [username],
    );
    const row = rows[0];
    if (!row || !(await argon2.verify(row.password_hash, password))) {
      return reply.code(401).send({ error: 'invalid_credentials' });
    }
    const token = await createSession(row.id);
    reply.setCookie(SESSION_COOKIE, token, cookieOptions());
    return { user: publicUser(row) };
  });

  app.post('/api/accounts/logout', async (request, reply) => {
    const token = request.cookies?.[SESSION_COOKIE];
    if (token && pool) await pool.query('delete from sessions where token = $1', [token]);
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  });

  app.get('/api/me', async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    return { user: publicUser(user) };
  });

  app.get('/api/me/stats', async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const { rows } = await pool.query(
      `select mp.match_id, mp.result, mp.character_id, mp.opponent_character_id,
              mp.rating_delta, mp.rating_after, mp.finished_at, u.username as opponent_username
       from match_participants mp
       join users u on u.id = mp.opponent_user_id
       where mp.user_id = $1
       order by mp.finished_at desc
       limit 10`,
      [user.id],
    );
    return buildUserStats(user, rows);
  });
}

function cookieOptions() {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    maxAge: 60 * 60 * 24 * 14,
  };
}

async function registerSocket(io) {
  io.use(async (socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie ?? '';
      const token = rawCookie
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
        ?.slice(SESSION_COOKIE.length + 1);
      const user = await getUserBySessionToken(token);
      if (!user) return next(new Error('login_required'));
      socket.data.user = user;
      next();
    } catch (error) {
      next(error);
    }
  });

  io.on('connection', (socket) => {
    socket.on('join_queue', async (payload = {}) => {
      try {
        removeFromQueues(socket.id);
        const key = queueKey(payload.passphrase);
        const queue = getQueue(key);
        const player = {
          socket,
          user: socket.data.user,
          loadout: sanitizeLoadout(payload),
        };
        const opponentIndex = queue.findIndex((entry) => entry.user.id !== player.user.id);
        if (opponentIndex === -1) {
          queue.push(player);
          socket.emit('queue_waiting', { scope: key === 'public' ? 'public' : 'private' });
          return;
        }

        const opponent = queue.splice(opponentIndex, 1)[0];
        const match = await createMatch(opponent, player);
        const room = `match:${match.id}`;
        opponent.socket.join(room);
        socket.join(room);
        activeMatches.set(match.id, {
          id: match.id,
          room,
          seed: match.seed,
          players: [opponent, player],
          resultReports: new Map(),
          finished: false,
        });

        opponent.socket.emit('match_found', {
          matchId: match.id,
          room,
          seed: match.seed,
          serverTickRate: 20,
          isPlayer1: true,
          opponentData: {
            username: player.user.username,
            characterId: player.loadout.characterId,
            bulletCodes: player.loadout.bulletCodes,
            bulletCode: player.loadout.bulletCodes[0],
          },
        });
        socket.emit('match_found', {
          matchId: match.id,
          room,
          seed: match.seed,
          serverTickRate: 20,
          isPlayer1: false,
          opponentData: {
            username: opponent.user.username,
            characterId: opponent.loadout.characterId,
            bulletCodes: opponent.loadout.bulletCodes,
            bulletCode: opponent.loadout.bulletCodes[0],
          },
        });
      } catch (error) {
        socket.emit('matchmaking_error', { error: error.message });
      }
    });

    socket.on('client_input', (payload = {}) => {
      const match = activeMatches.get(payload.matchId);
      if (!match || match.finished) return;
      socket.to(match.room).emit('client_input', {
        ...payload,
        userId: socket.data.user.id,
      });
    });

    socket.on('game_event', (payload = {}) => {
      if (payload.room) socket.to(payload.room).emit('game_event', payload);
    });

    socket.on('report_game_over', async (payload = {}) => {
      await adjudicateGameOverReport(socket, payload);
    });

    socket.on('disconnect', async () => {
      removeFromQueues(socket.id);
      for (const match of activeMatches.values()) {
        if (match.finished) continue;
        const leaving = match.players.find((entry) => entry.socket.id === socket.id);
        const remaining = match.players.find((entry) => entry.socket.id !== socket.id);
        if (leaving && remaining) {
          await finishMatch(match.id, remaining.user.id, 'disconnect');
        }
      }
    });
  });
}

export async function buildServer() {
  await migrate();
  const app = Fastify({ logger: true });
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN?.split(',') ?? true,
    credentials: true,
  });
  await app.register(cookie);
  registerRoutes(app);

  const httpServer = app.server;
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN?.split(',') ?? true,
      credentials: true,
    },
  });
  await registerSocket(io);
  await app.ready();

  return { app, httpServer, io };
}

export async function startServer(port = Number(process.env.PORT || 3000), host = process.env.HOST || '0.0.0.0') {
  const { app, httpServer } = await buildServer();
  return new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(port, host, () => {
      httpServer.off('error', reject);
      const address = httpServer.address();
      const boundPort = typeof address === 'object' && address ? address.port : port;
      app.log.info(`Backend server listening on ${host}:${boundPort}`);
      resolve(httpServer);
    });
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startServer().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
