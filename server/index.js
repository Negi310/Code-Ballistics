import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import { Server } from 'socket.io';
import { Pool } from 'pg';
import argon2 from 'argon2';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  createMatchRuntime,
  registerSocket,
  shutdownMatchRuntime,
} from './matchmaking.js';

const SESSION_COOKIE = 'cb_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;
const DEFAULT_FIXED_WINDOW_MAX_ENTRIES = 10000;

function normalizeInteger(value, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (value === undefined || value === null || String(value).trim() === '') return fallback;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < min || number > max) return fallback;
  return number;
}

export function createFixedWindowLimiter({
  max,
  windowMs,
  maxEntries = DEFAULT_FIXED_WINDOW_MAX_ENTRIES,
  clock = Date.now,
} = {}) {
  const normalizedMax = normalizeInteger(max, 10, { min: 1, max: 10000 });
  const normalizedWindowMs = normalizeInteger(windowMs, 60000, { min: 1000, max: 24 * 60 * 60 * 1000 });
  const normalizedMaxEntries = normalizeInteger(
    maxEntries,
    DEFAULT_FIXED_WINDOW_MAX_ENTRIES,
    { min: 1, max: 100000 },
  );
  const entries = new Map();
  let overflowEntry = null;
  let nextExpiryAt = Number.POSITIVE_INFINITY;

  const purgeExpired = (now) => {
    if (now < nextExpiryAt && (!overflowEntry || overflowEntry.resetAt > now)) return;
    nextExpiryAt = Number.POSITIVE_INFINITY;
    for (const [entryKey, entry] of entries) {
      if (entry.resetAt <= now) entries.delete(entryKey);
      else nextExpiryAt = Math.min(nextExpiryAt, entry.resetAt);
    }
    if (overflowEntry?.resetAt <= now) overflowEntry = null;
  };

  const newEntry = (now) => ({ count: 0, resetAt: now + normalizedWindowMs });

  return {
    consume(key) {
      const clockValue = Number(clock());
      const now = Number.isFinite(clockValue) ? clockValue : Date.now();
      purgeExpired(now);
      let entry = entries.get(key);
      if (!entry) {
        if (entries.size < normalizedMaxEntries) {
          entry = newEntry(now);
          entries.set(key, entry);
          nextExpiryAt = Math.min(nextExpiryAt, entry.resetAt);
        } else {
          // Unknown IPs share one fail-closed bucket once the bounded map is full.
          overflowEntry ??= newEntry(now);
          entry = overflowEntry;
        }
      }
      entry.count++;
      return {
        allowed: entry.count <= normalizedMax,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    },
    get trackedKeyCount() {
      return entries.size;
    },
  };
}

function createDefaultPool() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const hasPgEnvironment = Boolean(process.env.PGHOST || process.env.PGDATABASE || process.env.PGUSER);
  if (!databaseUrl && !hasPgEnvironment) return null;
  return new Pool({
    ...(databaseUrl ? { connectionString: databaseUrl } : {}),
    connectionTimeoutMillis: normalizeInteger(process.env.PGCONNECT_TIMEOUT_MS, 5000, { min: 100, max: 60000 }),
    idleTimeoutMillis: normalizeInteger(process.env.PGIDLE_TIMEOUT_MS, 30000, { min: 1000, max: 10 * 60 * 1000 }),
    statement_timeout: normalizeInteger(process.env.PGSTATEMENT_TIMEOUT_MS, 10000, { min: 100, max: 5 * 60 * 1000 }),
    query_timeout: normalizeInteger(process.env.PGQUERY_TIMEOUT_MS, 12000, { min: 100, max: 5 * 60 * 1000 }),
    max: normalizeInteger(process.env.PGPOOL_MAX, 10, { min: 1, max: 100 }),
    application_name: 'code-ballistics-server',
  });
}

export function publicUser(row) {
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

async function createSession(database, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  await database.query(
    `insert into sessions (token_hash, user_id, expires_at)
     values ($1, $2, $3)`,
    [tokenHash, userId, expiresAt],
  );
  return token;
}

async function registerUserAndSession(database, username, passwordHash) {
  const client = await database.connect();
  try {
    await client.query('begin');
    const { rows } = await client.query(
      `insert into users (username, password_hash)
       values ($1, $2)
       returning id, username, rating, wins, losses, draws`,
      [username, passwordHash],
    );
    const token = await createSession(client, rows[0].id);
    await client.query('commit');
    return { user: rows[0], token };
  } catch (error) {
    try {
      await client.query('rollback');
    } catch {
      // Preserve the original registration failure.
    }
    throw error;
  } finally {
    client.release();
  }
}

async function getUserBySessionToken(database, token) {
  if (!token || !database) return null;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const { rows } = await database.query(
    `select u.id, u.username, u.rating, u.wins, u.losses, u.draws
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [tokenHash],
  );
  return rows[0] ?? null;
}

async function requireUser(database, request, reply) {
  if (!database) {
    reply.code(503).send({ error: 'database_unavailable' });
    return null;
  }
  const user = await getUserBySessionToken(database, request.cookies?.[SESSION_COOKIE]);
  if (!user) {
    reply.code(401).send({ error: 'login_required' });
    return null;
  }
  return user;
}

export async function migrate(database) {
  if (!database) return;
  await database.query(`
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
      token_hash text primary key,
      user_id uuid not null references users(id) on delete cascade,
      expires_at timestamptz not null,
      created_at timestamptz not null default now()
    );

    do $migration$
    begin
      if exists (
        select 1 from information_schema.columns
        where table_schema = current_schema()
          and table_name = 'sessions'
          and column_name = 'token'
      ) then
        if not exists (
          select 1 from information_schema.columns
          where table_schema = current_schema()
            and table_name = 'sessions'
            and column_name = 'token_hash'
        ) then
          execute 'alter table sessions add column token_hash text';
        end if;
        execute 'update sessions
                 set token_hash = encode(digest(token, ''sha256''), ''hex'')
                 where token_hash is null and token is not null';
        execute 'delete from sessions where token_hash is null';
        execute 'alter table sessions alter column token_hash set not null';
        execute 'alter table sessions drop constraint if exists sessions_pkey';
        execute 'alter table sessions add constraint sessions_pkey primary key (token_hash)';
        execute 'alter table sessions drop column token';
        execute 'drop index if exists sessions_token_hash_key';
      elsif exists (
        select 1 from information_schema.columns
        where table_schema = current_schema()
          and table_name = 'sessions'
          and column_name = 'token_hash'
          and is_nullable = 'YES'
      ) then
        execute 'delete from sessions where token_hash is null';
        execute 'alter table sessions alter column token_hash set not null';
      end if;
    end
    $migration$;
    create index if not exists sessions_expires_at_idx on sessions(expires_at);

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
    create index if not exists match_participants_user_finished_idx
      on match_participants(user_id, finished_at desc);

    update matches
      set status = 'aborted', finished_at = coalesce(finished_at, now())
      where status = 'active';
    delete from sessions where expires_at <= now();
  `);
}

function cookieOptions() {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    maxAge: SESSION_TTL_SECONDS,
  };
}

function registerRoutes(app, database, authLimiter) {
  app.get('/health', async (_request, reply) => {
    if (!database) return reply.code(503).send({ ok: false, database: 'unavailable' });
    try {
      await database.query('select 1');
      return { ok: true, database: 'ready' };
    } catch (error) {
      app.log.error({ err: error }, 'Database health check failed');
      return reply.code(503).send({ ok: false, database: 'unavailable' });
    }
  });

  app.post('/api/accounts/register', async (request, reply) => {
    if (!database) return reply.code(503).send({ error: 'database_unavailable' });
    const limit = authLimiter.consume(request.ip);
    if (!limit.allowed) {
      return reply.header('Retry-After', limit.retryAfterSeconds).code(429).send({ error: 'rate_limited' });
    }
    const username = String(request.body?.username ?? '').trim();
    const password = String(request.body?.password ?? '');
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      return reply.code(400).send({ error: 'invalid_username' });
    }
    if (password.length < 8 || password.length > 128) {
      return reply.code(400).send({ error: 'invalid_password' });
    }

    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    try {
      const { user, token } = await registerUserAndSession(database, username, passwordHash);
      reply.setCookie(SESSION_COOKIE, token, cookieOptions());
      return { user: publicUser(user) };
    } catch (error) {
      if (error.code === '23505') return reply.code(409).send({ error: 'username_taken' });
      throw error;
    }
  });

  app.post('/api/accounts/login', async (request, reply) => {
    if (!database) return reply.code(503).send({ error: 'database_unavailable' });
    const limit = authLimiter.consume(request.ip);
    if (!limit.allowed) {
      return reply.header('Retry-After', limit.retryAfterSeconds).code(429).send({ error: 'rate_limited' });
    }
    const username = String(request.body?.username ?? '').trim();
    const password = String(request.body?.password ?? '');
    if (username.length > 20 || password.length > 128) {
      return reply.code(401).send({ error: 'invalid_credentials' });
    }
    const { rows } = await database.query(
      'select id, username, password_hash, rating, wins, losses, draws from users where username = $1',
      [username],
    );
    const row = rows[0];
    if (!row || !(await argon2.verify(row.password_hash, password))) {
      return reply.code(401).send({ error: 'invalid_credentials' });
    }
    const token = await createSession(database, row.id);
    reply.setCookie(SESSION_COOKIE, token, cookieOptions());
    return { user: publicUser(row) };
  });

  app.post('/api/accounts/logout', async (request, reply) => {
    const token = request.cookies?.[SESSION_COOKIE];
    if (token && database) {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      await database.query('delete from sessions where token_hash = $1', [tokenHash]);
    }
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  });

  app.get('/api/me', async (request, reply) => {
    const user = await requireUser(database, request, reply);
    if (!user) return;
    return { user: publicUser(user) };
  });

  app.get('/api/me/stats', async (request, reply) => {
    const user = await requireUser(database, request, reply);
    if (!user) return;
    const { rows } = await database.query(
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

function configuredCorsOrigin() {
  const origins = process.env.CORS_ORIGIN
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (origins?.length) return origins;
  return process.env.NODE_ENV === 'production' ? false : true;
}

function normalizeOrigin(origin) {
  try {
    return new URL(origin).origin;
  } catch {
    return null;
  }
}

function createSocketOriginGuard(corsOrigin) {
  const allowedOrigins = new Set(
    (Array.isArray(corsOrigin) ? corsOrigin : typeof corsOrigin === 'string' ? [corsOrigin] : [])
      .map(normalizeOrigin)
      .filter(Boolean),
  );
  return (request, callback) => {
    const origin = request.headers.origin;
    if (!origin || corsOrigin === true) {
      callback(null, true);
      return;
    }
    const normalizedOrigin = normalizeOrigin(origin);
    if (!normalizedOrigin) {
      callback(null, false);
      return;
    }
    if (allowedOrigins.size > 0) {
      callback(null, allowedOrigins.has(normalizedOrigin));
      return;
    }
    const forwardedProtocol = String(request.headers['x-forwarded-proto'] ?? '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const protocol = forwardedProtocol || (request.socket.encrypted ? 'https' : 'http');
    const host = String(request.headers.host ?? '').trim();
    const requestOrigin = host.length > 0 ? normalizeOrigin(`${protocol}://${host}`) : null;
    callback(null, requestOrigin !== null && normalizedOrigin === requestOrigin);
  };
}

function cookieTokenFromSocket(socket) {
  const rawCookie = socket.handshake.headers.cookie ?? '';
  return rawCookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
}

export async function buildServer(options = {}) {
  const ownsPool = !Object.prototype.hasOwnProperty.call(options, 'pool');
  const database = ownsPool ? createDefaultPool() : options.pool;

  let app;
  try {
    app = Fastify({
      logger: options.logger ?? true,
      trustProxy: options.trustProxy ?? process.env.TRUST_PROXY === 'true',
    });
  } catch (error) {
    if (ownsPool && database) await database.end().catch(() => {});
    throw error;
  }
  let io = null;
  let runtime = null;
  let transportShutdownPromise = null;
  let poolClosePromise = null;
  const closeOwnedPool = () => {
    if (!poolClosePromise) {
      poolClosePromise = ownsPool && database ? Promise.resolve(database.end()) : Promise.resolve();
    }
    return poolClosePromise;
  };
  const shutdownTransport = () => {
    if (!transportShutdownPromise) {
      transportShutdownPromise = (async () => {
        if (runtime) await shutdownMatchRuntime(runtime);
        if (io) await io.close();
      })();
    }
    return transportShutdownPromise;
  };

  try {
    if (options.runMigrations !== false) await migrate(database);
    const corsOrigin = options.corsOrigin ?? configuredCorsOrigin();
    await app.register(cors, { origin: corsOrigin, credentials: true });
    await app.register(cookie);
    const authLimiter = createFixedWindowLimiter({
      max: options.authRateLimitMax ?? process.env.AUTH_RATE_LIMIT_MAX,
      windowMs: options.authRateLimitWindowMs ?? process.env.AUTH_RATE_LIMIT_WINDOW_MS,
    });
    registerRoutes(app, database, authLimiter);

    io = new Server(app.server, {
      cors: { origin: corsOrigin, credentials: true },
      allowRequest: createSocketOriginGuard(corsOrigin),
      maxHttpBufferSize: 64 * 1024,
    });
    runtime = createMatchRuntime({
      database,
      disconnectGraceMs: normalizeInteger(
        options.disconnectGraceMs ?? process.env.DISCONNECT_GRACE_MS,
        5000,
        { min: 0, max: 5 * 60 * 1000 },
      ),
      resultReportTimeoutMs: normalizeInteger(
        options.resultReportTimeoutMs ?? process.env.RESULT_REPORT_TIMEOUT_MS,
        15000,
        { min: 0, max: 5 * 60 * 1000 },
      ),
      completedResultTtlMs: normalizeInteger(
        options.completedResultTtlMs ?? process.env.COMPLETED_RESULT_TTL_MS,
        5 * 60 * 1000,
        { min: 0, max: 24 * 60 * 60 * 1000 },
      ),
      completedResultMaxEntries: normalizeInteger(
        options.completedResultMaxEntries ?? process.env.COMPLETED_RESULT_MAX_ENTRIES,
        10000,
        { min: 2, max: 100000 },
      ),
      logger: app.log,
    });
    const authenticateSocket = options.authenticateSocket
      ?? ((socket) => getUserBySessionToken(database, cookieTokenFromSocket(socket)));
    await registerSocket(io, { runtime, authenticateSocket });

    app.addHook('preClose', async () => {
      await shutdownTransport();
    });
    app.addHook('onClose', async () => {
      await closeOwnedPool();
    });
    await app.ready();
    return { app, httpServer: app.server, io, runtime, pool: database };
  } catch (error) {
    try {
      await app.close();
    } catch {
      // Continue the explicit cleanup below when boot failed before hooks ran.
    }
    await shutdownTransport().catch(() => {});
    await closeOwnedPool().catch(() => {});
    throw error;
  }
}

export async function startServer(
  port = normalizeInteger(process.env.PORT, 3000, { min: 1, max: 65535 }),
  host = process.env.HOST || '127.0.0.1',
) {
  const server = await buildServer();
  try {
    await server.app.listen({ port, host });
  } catch (error) {
    await server.app.close().catch(() => {});
    throw error;
  }
  const address = server.httpServer.address();
  const boundPort = typeof address === 'object' && address ? address.port : port;
  server.app.log.info(`Backend server listening on ${host}:${boundPort}`);
  server.httpServer.fastify = server.app;
  return server.httpServer;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startServer().then((httpServer) => {
    const shutdown = async (signal) => {
      httpServer.fastify.log.info({ signal }, 'Shutting down backend');
      await httpServer.fastify.close();
      process.exit(0);
    };
    process.once('SIGTERM', () => void shutdown('SIGTERM'));
    process.once('SIGINT', () => void shutdown('SIGINT'));
  }).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
