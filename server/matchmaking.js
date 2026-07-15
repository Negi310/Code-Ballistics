import crypto from 'node:crypto';

const ELO_K = 32;
const MAX_BULLET_CODE_LENGTH = 5000;
const MAX_PASSPHRASE_LENGTH = 24;
const WORLD_WIDTH = 1040;
const MIN_FIRE_INTERVAL_MS = 50;
const DEFAULT_RESULT_REPORT_TIMEOUT_MS = 15000;
const DEFAULT_COMPLETED_RESULT_TTL_MS = 5 * 60 * 1000;
const DEFAULT_COMPLETED_RESULT_MAX_ENTRIES = 10000;
const ALLOWED_CHARACTER_IDS = new Set(['striker', 'phantom', 'fortress']);

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validMatchId(value) {
  return typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function finiteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function integerInRange(value, min, max) {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
    ? value
    : null;
}

export function createMatchRuntime({
  database = null,
  disconnectGraceMs = 5000,
  resultReportTimeoutMs = DEFAULT_RESULT_REPORT_TIMEOUT_MS,
  completedResultTtlMs = DEFAULT_COMPLETED_RESULT_TTL_MS,
  completedResultMaxEntries = DEFAULT_COMPLETED_RESULT_MAX_ENTRIES,
  logger = console,
} = {}) {
  const parsedGraceMs = Number(disconnectGraceMs);
  const parsedResultTimeoutMs = Number(resultReportTimeoutMs);
  const parsedCompletedResultTtlMs = Number(completedResultTtlMs);
  const parsedCompletedResultMaxEntries = Number(completedResultMaxEntries);
  return {
    database,
    disconnectGraceMs: Number.isFinite(parsedGraceMs) && parsedGraceMs >= 0 ? parsedGraceMs : 5000,
    resultReportTimeoutMs: Number.isFinite(parsedResultTimeoutMs) && parsedResultTimeoutMs >= 0
      ? parsedResultTimeoutMs
      : DEFAULT_RESULT_REPORT_TIMEOUT_MS,
    completedResultTtlMs: Number.isFinite(parsedCompletedResultTtlMs)
      && parsedCompletedResultTtlMs >= 0
      && parsedCompletedResultTtlMs <= 24 * 60 * 60 * 1000
      ? parsedCompletedResultTtlMs
      : DEFAULT_COMPLETED_RESULT_TTL_MS,
    completedResultMaxEntries: Number.isSafeInteger(parsedCompletedResultMaxEntries)
      && parsedCompletedResultMaxEntries >= 2
      && parsedCompletedResultMaxEntries <= 100000
      ? parsedCompletedResultMaxEntries
      : DEFAULT_COMPLETED_RESULT_MAX_ENTRIES,
    logger,
    waitingQueues: new Map(),
    activeMatches: new Map(),
    disconnectTimers: new Map(),
    resultTimers: new Map(),
    completedResults: new Map(),
    reservedUserIds: new Set(),
    pendingOperations: new Set(),
    shuttingDown: false,
    shutdownPromise: null,
  };
}

function clearRuntimeTimers(runtime) {
  for (const timer of runtime.disconnectTimers.values()) clearTimeout(timer);
  for (const timer of runtime.resultTimers.values()) clearTimeout(timer);
  runtime.disconnectTimers.clear();
  runtime.resultTimers.clear();
}

export function disposeMatchRuntime(runtime) {
  clearRuntimeTimers(runtime);
  runtime.waitingQueues.clear();
  runtime.activeMatches.clear();
  runtime.completedResults.clear();
  runtime.reservedUserIds.clear();
}

function trackRuntimeOperation(runtime, operation) {
  const promise = Promise.resolve(operation);
  runtime.pendingOperations.add(promise);
  promise.then(
    () => runtime.pendingOperations.delete(promise),
    () => runtime.pendingOperations.delete(promise),
  );
  return promise;
}

async function drainRuntimeOperations(runtime) {
  while (runtime.pendingOperations.size > 0) {
    await Promise.allSettled([...runtime.pendingOperations]);
  }
}

export function shutdownMatchRuntime(runtime, reason = 'server_shutdown') {
  if (runtime.shutdownPromise) return runtime.shutdownPromise;
  runtime.shuttingDown = true;
  clearRuntimeTimers(runtime);

  runtime.shutdownPromise = (async () => {
    await drainRuntimeOperations(runtime);
    const matches = [...runtime.activeMatches.values()].filter((match) => !match.finished);
    for (const match of matches) match.finishing = true;
    await Promise.all(matches.map((match) => markPersistedMatchSafely(runtime, match.id, 'aborted')));
    for (const match of matches) abortMatch(runtime, match, reason);
    runtime.waitingQueues.clear();
    runtime.completedResults.clear();
    runtime.reservedUserIds.clear();
  })();
  return runtime.shutdownPromise;
}

export function queueKey(passphrase) {
  const normalized = typeof passphrase === 'string'
    ? passphrase.normalize('NFKC').trim().toUpperCase().slice(0, MAX_PASSPHRASE_LENGTH)
    : '';
  if (!normalized) return 'public';
  const digest = crypto.createHash('sha256').update(normalized).digest('hex');
  return `private:${digest}`;
}

function getQueue(runtime, key) {
  let queue = runtime.waitingQueues.get(key);
  if (!queue) {
    queue = [];
    runtime.waitingQueues.set(key, queue);
  }
  return queue;
}

function deleteQueueIfEmpty(runtime, key) {
  if (runtime.waitingQueues.get(key)?.length === 0) runtime.waitingQueues.delete(key);
}

export function removeFromQueues(runtime, { socketId, userId } = {}) {
  for (const [key, queue] of runtime.waitingQueues) {
    for (let index = queue.length - 1; index >= 0; index--) {
      const entry = queue[index];
      if ((socketId && entry.socket.id === socketId) || (userId && entry.user.id === userId)) {
        queue.splice(index, 1);
      }
    }
    deleteQueueIfEmpty(runtime, key);
  }
}

export function sanitizeLoadout(payload) {
  const source = isRecord(payload) ? payload : {};
  const bulletCodes = Array.isArray(source.bulletCodes)
    ? source.bulletCodes.slice(0, 3).map((code) => String(code ?? '').slice(0, MAX_BULLET_CODE_LENGTH))
    : [String(source.bulletCode ?? '').slice(0, MAX_BULLET_CODE_LENGTH), '', ''];
  while (bulletCodes.length < 3) bulletCodes.push('');

  const requestedCharacterId = String(source.characterId ?? 'striker').slice(0, 64);
  return {
    characterId: ALLOWED_CHARACTER_IDS.has(requestedCharacterId) ? requestedCharacterId : 'striker',
    bulletCodes,
  };
}

export function ratingDelta(ratingA, ratingB, scoreA) {
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  return Math.round(ELO_K * (scoreA - expectedA));
}

export function validGameOverReport(payload) {
  if (!isRecord(payload)) return false;
  const winner = payload.winner;
  const snapshot = payload.snapshot;
  if (winner !== 'player' && winner !== 'enemy') return false;
  if (!isRecord(snapshot)) return false;
  const playerHp = finiteNumber(snapshot.playerHp);
  const enemyHp = finiteNumber(snapshot.enemyHp);
  if (playerHp === null || enemyHp === null) return false;
  return winner === 'player' ? enemyHp <= 0 : playerHp <= 0;
}

function findMatchForSocket(runtime, socket) {
  const matchId = socket.data.activeMatchId;
  if (!matchId) return null;
  const match = runtime.activeMatches.get(matchId);
  if (!match || match.finished) return null;
  const player = match.players.find((entry) => entry.socket?.id === socket.id);
  return player ? match : null;
}

function findActiveMatchForUser(runtime, userId) {
  for (const match of runtime.activeMatches.values()) {
    if (!match.finished && match.players.some((entry) => entry.user.id === userId)) return match;
  }
  return null;
}

function timerKey(matchId, userId) {
  return `${matchId}:${userId}`;
}

function clearDisconnectTimer(runtime, matchId, userId) {
  const key = timerKey(matchId, userId);
  const timer = runtime.disconnectTimers.get(key);
  if (timer) clearTimeout(timer);
  runtime.disconnectTimers.delete(key);
}

function clearResultTimer(runtime, matchId) {
  const timer = runtime.resultTimers.get(matchId);
  if (timer) clearTimeout(timer);
  runtime.resultTimers.delete(matchId);
}

function pruneCompletedResults(runtime, now = Date.now()) {
  for (const [userId, entry] of runtime.completedResults) {
    if (entry.expiresAt <= now) runtime.completedResults.delete(userId);
  }
  while (runtime.completedResults.size > runtime.completedResultMaxEntries) {
    const oldestUserId = runtime.completedResults.keys().next().value;
    if (oldestUserId === undefined) break;
    runtime.completedResults.delete(oldestUserId);
  }
}

function rememberCompletedResult(runtime, userId, payload) {
  if (runtime.completedResultTtlMs <= 0 || runtime.completedResultMaxEntries <= 0) return;
  const now = Date.now();
  pruneCompletedResults(runtime, now);
  runtime.completedResults.delete(userId);
  runtime.completedResults.set(userId, {
    payload: { ...payload },
    expiresAt: now + runtime.completedResultTtlMs,
  });
  pruneCompletedResults(runtime, now);
}

function getCompletedResult(runtime, userId) {
  pruneCompletedResults(runtime);
  return runtime.completedResults.get(userId)?.payload ?? null;
}

function takeCompletedResult(runtime, userId, matchId) {
  const payload = getCompletedResult(runtime, userId);
  if (!payload || payload.matchId !== matchId) return null;
  runtime.completedResults.delete(userId);
  return payload;
}

function scheduleResultResolution(runtime, match) {
  if (runtime.resultTimers.has(match.id) || match.finished || match.finishing) return;
  const timer = setTimeout(() => {
    runtime.resultTimers.delete(match.id);
    const operation = finishMatch(runtime, match.id, null, 'result_timeout_draw').catch((error) => {
      runtime.logger.error?.({ err: error, matchId: match.id }, 'Failed to resolve timed out result report');
    });
    trackRuntimeOperation(runtime, operation);
  }, runtime.resultReportTimeoutMs);
  runtime.resultTimers.set(match.id, timer);
}

function isUserBusy(runtime, userId) {
  return runtime.reservedUserIds.has(userId) || Boolean(findActiveMatchForUser(runtime, userId));
}

function reserveUsers(runtime, userIds) {
  if (userIds.some((userId) => isUserBusy(runtime, userId))) return false;
  for (const userId of userIds) runtime.reservedUserIds.add(userId);
  return true;
}

function releaseUsers(runtime, userIds) {
  for (const userId of userIds) runtime.reservedUserIds.delete(userId);
}

async function createMatchRecord(runtime, playerA, playerB) {
  const seedBytes = crypto.randomBytes(8);
  seedBytes[0] &= 0x7f;
  const seed = seedBytes.readBigUInt64BE().toString();
  if (!runtime.database) return { id: crypto.randomUUID(), seed };
  const { rows } = await runtime.database.query(
    `insert into matches (player1_id, player2_id, seed)
     values ($1, $2, $3)
     returning id, seed`,
    [playerA.user.id, playerB.user.id, seed],
  );
  return { id: rows[0].id, seed: String(rows[0].seed) };
}

async function markPersistedMatch(runtime, matchId, status) {
  if (!runtime.database) return;
  await runtime.database.query(
    `update matches
     set status = $2, finished_at = coalesce(finished_at, now())
     where id = $1 and status = 'active'`,
    [matchId, status],
  );
}

async function markPersistedMatchSafely(runtime, matchId, status) {
  try {
    await markPersistedMatch(runtime, matchId, status);
  } catch (error) {
    runtime.logger.error?.({ err: error, matchId, status }, 'Failed to update persisted match status');
  }
}

function makeResultRows(match, winnerUserId, reason, currentUsers) {
  const [player1, player2] = match.players;
  const current1 = currentUsers.get(player1.user.id) ?? player1.user;
  const current2 = currentUsers.get(player2.user.id) ?? player2.user;
  const isDraw = winnerUserId === null;
  const p1Score = isDraw ? 0.5 : winnerUserId === player1.user.id ? 1 : 0;
  const p2Score = isDraw ? 0.5 : 1 - p1Score;
  const p1Delta = ratingDelta(current1.rating, current2.rating, p1Score);
  const p2Delta = -p1Delta;
  const losingResult = reason === 'disconnect' ? 'disconnect' : reason === 'forfeit' ? 'forfeit' : 'loss';
  const p1Result = isDraw ? 'draw' : p1Score === 1 ? 'win' : losingResult;
  const p2Result = isDraw ? 'draw' : p2Score === 1 ? 'win' : losingResult;

  return [
    { player: player1, opponent: player2, current: current1, delta: p1Delta, result: p1Result },
    { player: player2, opponent: player1, current: current2, delta: p2Delta, result: p2Result },
  ];
}

async function persistMatchResult(runtime, match, winnerUserId, reason) {
  if (!runtime.database) {
    const currentUsers = new Map(match.players.map((player) => [player.user.id, player.user]));
    return makeResultRows(match, winnerUserId, reason, currentUsers).map((item) => ({
      ...item,
      updatedUser: {
        ...item.current,
        rating: item.current.rating + item.delta,
        wins: item.current.wins + (item.result === 'win' ? 1 : 0),
        losses: item.current.losses
          + (item.result === 'loss' || item.result === 'disconnect' || item.result === 'forfeit' ? 1 : 0),
        draws: item.current.draws + (item.result === 'draw' ? 1 : 0),
      },
    }));
  }

  const client = await runtime.database.connect();
  try {
    await client.query('begin');
    const userIds = match.players.map((player) => player.user.id);
    const { rows: lockedUsers } = await client.query(
      `select id, username, rating, wins, losses, draws
       from users
       where id = any($1::uuid[])
       order by id
       for update`,
      [userIds],
    );
    if (lockedUsers.length !== 2) throw new Error('match_user_missing');
    const currentUsers = new Map(lockedUsers.map((user) => [user.id, user]));
    const results = makeResultRows(match, winnerUserId, reason, currentUsers);

    const matchUpdate = await client.query(
      `update matches
       set winner_user_id = $2, status = $3, finished_at = now()
       where id = $1 and status = 'active'`,
      [match.id, winnerUserId, reason],
    );
    if (matchUpdate.rowCount !== 1) throw new Error('match_not_active');

    for (const item of results) {
      const wins = item.result === 'win' ? 1 : 0;
      const losses = item.result === 'loss' || item.result === 'disconnect' || item.result === 'forfeit' ? 1 : 0;
      const draws = item.result === 'draw' ? 1 : 0;
      const ratingAfter = item.current.rating + item.delta;
      const { rows: updatedUsers } = await client.query(
        `update users
         set rating = rating + $2, wins = wins + $3, losses = losses + $4,
             draws = draws + $5, updated_at = now()
         where id = $1
         returning id, username, rating, wins, losses, draws`,
        [item.player.user.id, item.delta, wins, losses, draws],
      );
      if (updatedUsers.length !== 1) throw new Error('match_user_update_failed');
      item.updatedUser = updatedUsers[0];

      await client.query(
        `insert into match_participants
         (match_id, user_id, opponent_user_id, character_id, opponent_character_id,
          rating_before, rating_after, rating_delta, result)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          match.id,
          item.player.user.id,
          item.opponent.user.id,
          item.player.loadout.characterId,
          item.opponent.loadout.characterId,
          item.current.rating,
          ratingAfter,
          item.delta,
          item.result,
        ],
      );
    }

    await client.query('commit');
    return results;
  } catch (error) {
    try {
      await client.query('rollback');
    } catch (rollbackError) {
      runtime.logger.error?.({ err: rollbackError, matchId: match.id }, 'Match transaction rollback failed');
    }
    throw error;
  } finally {
    client.release();
  }
}

function abortMatch(runtime, match, reason) {
  match.finished = true;
  match.finishing = false;
  clearResultTimer(runtime, match.id);
  for (const player of match.players) {
    clearDisconnectTimer(runtime, match.id, player.user.id);
    if (player.socket) {
      player.socket.data.lastFinishedMatchId = match.id;
      if (player.socket.data.activeMatchId === match.id) delete player.socket.data.activeMatchId;
    }
    player.socket?.leave(match.room);
    if (player.socket?.connected) player.socket.emit('match_cancelled', { matchId: match.id, reason });
  }
  runtime.activeMatches.delete(match.id);
}

export function finishMatch(runtime, matchId, winnerUserId, reason = 'completed') {
  const match = runtime.activeMatches.get(matchId);
  if (!match || match.finished) return Promise.resolve(null);
  if (match.finishPromise) return match.finishPromise;
  if (match.finishing) return Promise.resolve(null);
  if (winnerUserId !== null && !match.players.some((player) => player.user.id === winnerUserId)) {
    return Promise.reject(new Error('winner_not_in_match'));
  }
  match.finishing = true;
  clearResultTimer(runtime, match.id);

  const operation = (async () => {
    let results;
    try {
      results = await persistMatchResult(runtime, match, winnerUserId, reason);
    } catch (error) {
      match.finishing = false;
      try {
        await markPersistedMatch(runtime, match.id, 'aborted');
      } catch (markError) {
        runtime.logger.error?.({ err: markError, matchId: match.id }, 'Failed to mark match aborted');
      }
      abortMatch(runtime, match, 'persistence_error');
      throw error;
    }

    match.finished = true;
    match.finishing = false;
    for (const item of results) {
      Object.assign(item.player.user, item.updatedUser);
      if (item.player.socket) {
        Object.assign(item.player.socket.data.user, item.updatedUser);
        item.player.socket.data.lastFinishedMatchId = match.id;
      }
      const finishedPayload = {
        matchId,
        result: item.result,
        ratingDelta: item.delta,
        rating: item.updatedUser.rating,
      };
      if (item.player.socket) item.player.socket.data.lastFinishedPayload = finishedPayload;
      rememberCompletedResult(runtime, item.player.user.id, finishedPayload);
      if (item.player.socket?.connected) {
        item.player.socket.emit('match_finished', finishedPayload);
      }
      clearDisconnectTimer(runtime, match.id, item.player.user.id);
      if (item.player.socket?.data.activeMatchId === match.id) delete item.player.socket.data.activeMatchId;
      item.player.socket?.leave(match.room);
    }
    runtime.activeMatches.delete(matchId);
    return { matchId, winnerUserId };
  })();
  match.finishPromise = trackRuntimeOperation(runtime, operation);
  return match.finishPromise;
}

function sanitizeGameEvent(payload) {
  if (!isRecord(payload)) return null;
  if (payload.type === 'player_state') {
    const x = finiteNumber(payload.x);
    const vx = finiteNumber(payload.vx);
    const selectedSlot = integerInRange(payload.selectedSlot, 0, 2);
    const unlockedSlots = integerInRange(payload.unlockedSlots, 1, 3);
    const charge = finiteNumber(payload.charge);
    const tick = integerInRange(payload.tick, 0, Number.MAX_SAFE_INTEGER);
    if ([x, vx, selectedSlot, unlockedSlots, charge, tick].some((value) => value === null)) return null;
    return {
      type: 'player_state',
      x: clamp(x, 0, WORLD_WIDTH),
      vx: clamp(vx, -20, 20),
      selectedSlot,
      unlockedSlots,
      charge: clamp(charge, 0, 100000),
      tick,
    };
  }
  if (payload.type === 'player_fire') {
    const slot = integerInRange(payload.slot, 0, 2);
    const x = finiteNumber(payload.x);
    if (slot === null || x === null) return null;
    return { type: 'player_fire', slot, x: clamp(x, 0, WORLD_WIDTH) };
  }
  return null;
}

function consumeSocketToken(socket, key, { capacity, refillPerSecond }) {
  const now = Date.now();
  const buckets = socket.data.rateLimitBuckets ??= new Map();
  const previous = buckets.get(key);
  const bucket = previous ?? { tokens: capacity, updatedAt: now };
  const elapsedSeconds = Math.max(0, now - bucket.updatedAt) / 1000;
  bucket.tokens = Math.min(capacity, bucket.tokens + elapsedSeconds * refillPerSecond);
  bucket.updatedAt = now;
  if (bucket.tokens < 1) {
    buckets.set(key, bucket);
    return false;
  }
  bucket.tokens -= 1;
  buckets.set(key, bucket);
  return true;
}

function safeOn(runtime, socket, eventName, handler) {
  socket.on(eventName, (incomingPayload, incomingAck) => {
    let payload = incomingPayload;
    let ack = incomingAck;
    if (typeof payload === 'function' && ack === undefined) {
      ack = payload;
      payload = undefined;
    }
    let acknowledged = false;
    const respond = (response) => {
      if (acknowledged || typeof ack !== 'function') return false;
      acknowledged = true;
      ack(response);
      return true;
    };
    if (runtime.shuttingDown) {
      respond({ ok: false, error: 'server_shutting_down' });
      return;
    }

    const operation = Promise.resolve()
      .then(() => handler(payload, respond))
      .catch((error) => {
        runtime.logger.error?.({ err: error, eventName, socketId: socket.id }, 'Socket handler failed');
        const responded = respond({ ok: false, error: 'internal_error' });
        if (!responded && socket.connected) {
          socket.emit('server_error', { event: eventName, error: 'internal_error' });
        }
      });
    trackRuntimeOperation(runtime, operation);
  });
}

function rejectEvent(respond, error, matchId) {
  respond({
    ok: false,
    ...(matchId ? { matchId } : {}),
    error,
  });
}

function handleGameEvent(runtime, socket, payload, respond) {
  if (!consumeSocketToken(socket, 'game_event', { capacity: 45, refillPerSecond: 30 })) {
    rejectEvent(respond, 'rate_limited');
    return;
  }
  const event = sanitizeGameEvent(payload);
  if (!event) {
    rejectEvent(respond, 'invalid_payload');
    return;
  }

  const match = findMatchForSocket(runtime, socket);
  if (!match) {
    rejectEvent(respond, 'not_in_match');
    return;
  }
  if (match.finishing) {
    rejectEvent(respond, 'match_finishing', match.id);
    return;
  }

  const player = match.players.find((entry) => entry.socket?.id === socket.id);
  if (!player || socket.data.activeMatchId !== match.id) {
    rejectEvent(respond, 'not_match_participant', match.id);
    return;
  }

  if (event.type === 'player_state') {
    player.unlockedSlots = event.unlockedSlots;
    socket.to(match.room).emit('game_event', { ...event, room: match.room });
    respond({ ok: true, matchId: match.id });
    return;
  }

  if (event.slot >= player.unlockedSlots) {
    rejectEvent(respond, 'slot_locked', match.id);
    return;
  }
  const now = Date.now();
  if (now - player.lastFireAt < MIN_FIRE_INTERVAL_MS) {
    rejectEvent(respond, 'fire_cooldown', match.id);
    return;
  }

  const shotSequence = match.shotSequence + 1;
  const shotSeed = `${match.seed}:shot:${shotSequence}`;
  player.lastFireAt = now;
  match.shotSequence = shotSequence;
  const authoritativeEvent = {
    ...event,
    room: match.room,
    matchId: match.id,
    shotSequence,
    shotSeed,
  };
  respond({ ok: true, matchId: match.id, shotSequence, shotSeed });
  socket.to(match.room).emit('game_event', authoritativeEvent);
}

async function leaveMatch(runtime, socket, payload, respond) {
  if (!isRecord(payload)
    || typeof payload.matchId !== 'string'
    || payload.matchId.length === 0
    || payload.matchId.length > 128) {
    rejectEvent(respond, 'invalid_payload');
    return;
  }

  const matchId = payload.matchId;
  const match = runtime.activeMatches.get(matchId);
  if (!match || match.finished) {
    const cachedResult = getCompletedResult(runtime, socket.data.user.id);
    if (socket.data.lastFinishedMatchId === matchId || cachedResult?.matchId === matchId) {
      socket.data.lastFinishedMatchId = matchId;
      respond({
        ok: true,
        matchId,
        status: 'already_finished',
        alreadyFinished: true,
      });
      return;
    }
    rejectEvent(respond, 'match_not_found', matchId);
    return;
  }

  const leaving = match.players.find((entry) => entry.socket?.id === socket.id);
  if (!leaving || socket.data.activeMatchId !== match.id) {
    rejectEvent(respond, 'not_match_participant', match.id);
    return;
  }
  const opponent = match.players.find((entry) => entry.user.id !== leaving.user.id);
  if (!opponent) {
    rejectEvent(respond, 'match_not_found', match.id);
    return;
  }

  if (match.finishing) {
    if (match.finishPromise) {
      await match.finishPromise;
      respond({
        ok: true,
        matchId,
        status: 'already_finished',
        alreadyFinished: true,
      });
      return;
    }
    rejectEvent(respond, 'match_finishing', match.id);
    return;
  }

  socket.data.explicitLeaveMatchId = match.id;
  try {
    const result = await finishMatch(runtime, match.id, opponent.user.id, 'forfeit');
    if (!result && socket.data.lastFinishedMatchId !== match.id) {
      rejectEvent(respond, 'match_not_found', match.id);
      return;
    }
    respond({ ok: true, matchId, status: 'forfeited' });
  } finally {
    if (socket.data.explicitLeaveMatchId === match.id) delete socket.data.explicitLeaveMatchId;
  }
}

async function adjudicateGameOverReport(runtime, socket, payload) {
  if (!isRecord(payload)) {
    socket.emit('result_rejected', { error: 'invalid_payload' });
    return;
  }
  const match = runtime.activeMatches.get(String(payload.matchId ?? ''));
  if (!match || match.finished) {
    socket.emit('result_rejected', { matchId: payload.matchId, error: 'match_not_found' });
    return;
  }
  const reporter = match.players.find((entry) => entry.socket?.id === socket.id);
  const opponent = match.players.find((entry) => entry.socket?.id !== socket.id);
  if (!reporter || !opponent || socket.data.activeMatchId !== match.id) {
    if (match.finishing && match.players.some((entry) => entry.user.id === socket.data.user.id)) {
      socket.emit('result_pending', { matchId: match.id });
      return;
    }
    socket.emit('result_rejected', { matchId: match.id, error: 'not_match_participant' });
    return;
  }
  if (!validGameOverReport(payload)) {
    socket.emit('result_rejected', { matchId: match.id, error: 'invalid_game_over_snapshot' });
    return;
  }
  if (match.resultReports.has(reporter.user.id)) {
    socket.emit('result_rejected', { matchId: match.id, error: 'duplicate_result_report' });
    return;
  }

  const claimedWinnerUserId = payload.winner === 'player' ? reporter.user.id : opponent.user.id;
  match.resultReports.set(reporter.user.id, {
    claimedWinnerUserId,
    snapshot: {
      playerHp: payload.snapshot.playerHp,
      enemyHp: payload.snapshot.enemyHp,
    },
    reportedAt: Date.now(),
  });

  if (claimedWinnerUserId !== reporter.user.id) {
    await finishMatch(runtime, match.id, claimedWinnerUserId, 'server_adjudicated');
    return;
  }

  const opponentReport = match.resultReports.get(opponent.user.id);
  if (!opponentReport) {
    scheduleResultResolution(runtime, match);
    socket.emit('result_pending', { matchId: match.id });
    return;
  }
  if (opponentReport.claimedWinnerUserId === claimedWinnerUserId) {
    await finishMatch(runtime, match.id, claimedWinnerUserId, 'server_adjudicated');
    return;
  }
  for (const player of match.players) {
    if (player.socket?.connected) player.socket.emit('result_disputed', { matchId: match.id });
  }
  await finishMatch(runtime, match.id, null, 'disputed_draw');
}

async function abandonMatch(runtime, match, reason) {
  if (!runtime.activeMatches.has(match.id) || match.finished || match.finishing) return false;
  match.finishing = true;
  await markPersistedMatchSafely(runtime, match.id, 'abandoned');
  abortMatch(runtime, match, reason);
  return true;
}

function scheduleDisconnectResolution(runtime, match, leaving) {
  clearDisconnectTimer(runtime, match.id, leaving.user.id);
  const deadline = leaving.disconnectDeadlineAt ?? (Date.now() + runtime.disconnectGraceMs);
  leaving.disconnectDeadlineAt = deadline;
  const delay = Math.max(0, deadline - Date.now());
  const key = timerKey(match.id, leaving.user.id);
  const timer = setTimeout(() => {
    runtime.disconnectTimers.delete(key);
    const operation = (async () => {
      if (runtime.shuttingDown || !leaving.disconnectedAt || match.finished || match.finishing) return;
      const remaining = match.players.find((entry) => entry.user.id !== leaving.user.id);
      if (!remaining) return;
      if (remaining.disconnectedAt || !remaining.socket?.connected) {
        await abandonMatch(runtime, match, 'both_disconnected');
        return;
      }
      await finishMatch(runtime, match.id, remaining.user.id, 'disconnect');
    })().catch((error) => {
      runtime.logger.error?.({ err: error, matchId: match.id }, 'Failed to resolve disconnected match');
    });
    trackRuntimeOperation(runtime, operation);
  }, delay);
  runtime.disconnectTimers.set(key, timer);
}

function emitMatchResumed(socket, match, player) {
  const opponent = match.players.find((entry) => entry.user.id !== player.user.id);
  const serverNow = Date.now();
  const startsAt = Number.isFinite(match.startsAt) ? match.startsAt : serverNow;
  socket.emit('match_resumed', {
    matchId: match.id,
    room: match.room,
    seed: match.seed,
    serverNow,
    startDelayMs: Math.max(0, startsAt - serverNow),
    startsAt,
    serverTickRate: 20,
    isPlayer1: match.players[0].user.id === player.user.id,
    opponentData: opponent ? {
      username: opponent.user.username,
      characterId: opponent.loadout.characterId,
      bulletCodes: opponent.loadout.bulletCodes,
      bulletCode: opponent.loadout.bulletCodes[0],
    } : null,
  });
  return opponent;
}

async function resumeMatch(runtime, socket) {
  if (runtime.shuttingDown) return false;
  const match = findActiveMatchForUser(runtime, socket.data.user.id);
  if (!match || match.finishing) return false;
  const player = match.players.find((entry) => entry.user.id === socket.data.user.id);
  if (!player?.disconnectedAt || player.resuming) return false;

  player.resuming = true;
  clearDisconnectTimer(runtime, match.id, player.user.id);
  try {
    await socket.join(match.room);
    if (!socket.connected || match.finished || match.finishing || runtime.shuttingDown) {
      await socket.leave(match.room);
      if (!match.finished && !match.finishing && player.disconnectedAt) {
        scheduleDisconnectResolution(runtime, match, player);
      }
      return false;
    }

    player.socket = socket;
    player.user = socket.data.user;
    player.disconnectedAt = null;
    player.disconnectDeadlineAt = null;
    socket.data.activeMatchId = match.id;
    const opponent = emitMatchResumed(socket, match, player);
    if (opponent?.socket?.connected) opponent.socket.emit('opponent_reconnected', { matchId: match.id });
    return true;
  } catch (error) {
    await socket.leave(match.room).catch(() => {});
    if (!match.finished && !match.finishing && player.disconnectedAt) {
      scheduleDisconnectResolution(runtime, match, player);
    }
    throw error;
  } finally {
    player.resuming = false;
  }
}

const TERMINAL_RESULTS = new Set(['win', 'loss', 'draw', 'disconnect', 'forfeit']);
const CANCELLATION_STATUSES = new Set(['aborted', 'cancelled', 'abandoned']);

function emitResumeCancellation(socket, matchId, reason = 'match_unavailable') {
  socket.emit('match_cancelled', { matchId, reason });
}

async function loadPersistedMatchState(runtime, matchId, userId) {
  if (!runtime.database) return null;
  const { rows } = await runtime.database.query(
    `select m.status, mp.result, mp.rating_delta, mp.rating_after
     from matches m
     left join match_participants mp
       on mp.match_id = m.id and mp.user_id = $2
     where m.id = $1
       and (m.player1_id = $2 or m.player2_id = $2)
     limit 1`,
    [matchId, userId],
  );
  const row = rows[0];
  if (!row) return null;
  if (TERMINAL_RESULTS.has(row.result)
    && Number.isSafeInteger(row.rating_delta)
    && Number.isSafeInteger(row.rating_after)) {
    return {
      type: 'completed',
      payload: {
        matchId,
        result: row.result,
        ratingDelta: row.rating_delta,
        rating: row.rating_after,
      },
    };
  }
  return {
    type: 'cancelled',
    reason: CANCELLATION_STATUSES.has(row.status) ? row.status : 'match_unavailable',
  };
}

async function resumeRequestedMatch(runtime, socket, payload, respond) {
  if (!isRecord(payload) || !validMatchId(payload.matchId)) {
    rejectEvent(respond, 'invalid_payload');
    return;
  }
  const matchId = payload.matchId;
  const userId = socket.data.user.id;
  let match = runtime.activeMatches.get(matchId);
  if (match && !match.players.some((entry) => entry.user.id === userId)) match = null;
  if (match) {
    const player = match.players.find((entry) => entry.user.id === userId);
    if (match.finishing) {
      if (match.finishPromise) await match.finishPromise;
    } else if (player.socket?.id === socket.id && socket.data.activeMatchId === match.id) {
      respond({ ok: true, matchId, status: 'active' });
      return;
    } else if (player.disconnectedAt || !player.socket?.connected) {
      const resumed = await resumeMatch(runtime, socket);
      if (resumed) {
        respond({ ok: true, matchId, status: 'resumed' });
        return;
      }
    } else {
      emitResumeCancellation(socket, matchId);
      rejectEvent(respond, 'match_unavailable', matchId);
      return;
    }

    match = runtime.activeMatches.get(matchId);
    if (match) {
      if (match.finishing && match.finishPromise) await match.finishPromise;
      else {
        emitResumeCancellation(socket, matchId);
        rejectEvent(respond, 'match_unavailable', matchId);
        return;
      }
    }
  }

  const socketPayload = socket.data.lastFinishedPayload;
  if (socketPayload?.matchId === matchId) {
    takeCompletedResult(runtime, userId, matchId);
    socket.emit('match_finished', socketPayload);
    respond({ ok: true, matchId, status: 'finished' });
    return;
  }
  const cachedPayload = takeCompletedResult(runtime, userId, matchId);
  if (cachedPayload) {
    socket.data.lastFinishedMatchId = matchId;
    socket.data.lastFinishedPayload = cachedPayload;
    socket.emit('match_finished', cachedPayload);
    respond({ ok: true, matchId, status: 'finished' });
    return;
  }

  let persistedState = null;
  try {
    persistedState = await loadPersistedMatchState(runtime, matchId, userId);
  } catch (error) {
    runtime.logger.error?.({ err: error, matchId, userId }, 'Failed to load persisted match state');
  }
  if (persistedState?.type === 'completed') {
    socket.data.lastFinishedMatchId = matchId;
    socket.data.lastFinishedPayload = persistedState.payload;
    socket.emit('match_finished', persistedState.payload);
    respond({ ok: true, matchId, status: 'finished' });
    return;
  }

  emitResumeCancellation(socket, matchId, persistedState?.reason);
  respond({ ok: true, matchId, status: 'cancelled' });
}

function requeueConnectedPlayer(runtime, key, player) {
  if (runtime.shuttingDown || !player.socket.connected || findActiveMatchForUser(runtime, player.user.id)) return;
  const queue = getQueue(runtime, key);
  if (!queue.some((entry) => entry.user.id === player.user.id)) queue.unshift(player);
  player.socket.emit('queue_waiting', { scope: key === 'public' ? 'public' : 'private' });
}

async function joinQueue(runtime, socket, payload) {
  if (runtime.shuttingDown) {
    socket.emit('matchmaking_error', { error: 'server_shutting_down' });
    return;
  }
  if (socket.data.matchmaking) {
    socket.emit('matchmaking_error', { error: 'matchmaking_in_progress' });
    return;
  }
  const activeMatch = findActiveMatchForUser(runtime, socket.data.user.id);
  if (activeMatch) {
    const activePlayer = activeMatch.players.find((entry) => entry.user.id === socket.data.user.id);
    if (activePlayer?.socket?.id === socket.id && socket.data.activeMatchId === activeMatch.id) {
      emitMatchResumed(socket, activeMatch, activePlayer);
    }
    socket.emit('matchmaking_error', { error: 'already_in_match' });
    return;
  }
  if (runtime.reservedUserIds.has(socket.data.user.id)) {
    socket.emit('matchmaking_error', { error: 'already_in_match' });
    return;
  }

  removeFromQueues(runtime, { socketId: socket.id, userId: socket.data.user.id });
  const source = isRecord(payload) ? payload : {};
  const key = queueKey(source.passphrase);
  const queue = getQueue(runtime, key);
  const player = { socket, user: socket.data.user, loadout: sanitizeLoadout(source), disconnectedAt: null, lastFireAt: 0, unlockedSlots: 1 };
  for (let index = queue.length - 1; index >= 0; index--) {
    const entry = queue[index];
    if (!entry.socket.connected || isUserBusy(runtime, entry.user.id)) queue.splice(index, 1);
  }
  const opponentIndex = queue.findIndex((entry) => entry.user.id !== player.user.id);
  if (opponentIndex === -1) {
    queue.push(player);
    socket.emit('queue_waiting', { scope: key === 'public' ? 'public' : 'private' });
    return;
  }

  const opponent = queue.splice(opponentIndex, 1)[0];
  deleteQueueIfEmpty(runtime, key);
  const reservedUserIds = [opponent.user.id, player.user.id];
  if (!reserveUsers(runtime, reservedUserIds)) {
    requeueConnectedPlayer(runtime, key, opponent);
    socket.emit('matchmaking_error', { error: 'matchmaking_in_progress' });
    return;
  }

  socket.data.matchmaking = true;
  opponent.socket.data.matchmaking = true;
  socket.data.matchmakingCancelled = false;
  opponent.socket.data.matchmakingCancelled = false;
  let record = null;
  let room = null;

  const unavailable = (entry) => !entry.socket.connected || entry.socket.data.matchmakingCancelled;
  const leaveProvisionalRoom = async () => {
    if (!room) return;
    await Promise.allSettled([opponent, player].map(async (entry) => entry.socket.leave(room)));
  };
  const cancelCreatedMatch = async (status = 'cancelled') => {
    if (record) await markPersistedMatchSafely(runtime, record.id, status);
    await leaveProvisionalRoom();
  };

  try {
    try {
      record = await createMatchRecord(runtime, opponent, player);
    } catch (error) {
      requeueConnectedPlayer(runtime, key, opponent);
      runtime.logger.error?.({ err: error, socketId: socket.id }, 'Failed to create match');
      if (socket.connected) socket.emit('matchmaking_error', { error: 'match_creation_failed' });
      return;
    }

    if (runtime.shuttingDown || unavailable(player) || unavailable(opponent)) {
      await cancelCreatedMatch(runtime.shuttingDown ? 'aborted' : 'cancelled');
      if (!runtime.shuttingDown) {
        for (const survivor of [opponent, player].filter((entry) => !unavailable(entry))) {
          requeueConnectedPlayer(runtime, key, survivor);
        }
      }
      return;
    }
    if (findActiveMatchForUser(runtime, player.user.id) || findActiveMatchForUser(runtime, opponent.user.id)) {
      await cancelCreatedMatch();
      socket.emit('matchmaking_error', { error: 'already_in_match' });
      requeueConnectedPlayer(runtime, key, opponent);
      return;
    }

    room = `match:${record.id}`;
    try {
      await opponent.socket.join(room);
      await socket.join(room);
    } catch (error) {
      await cancelCreatedMatch();
      requeueConnectedPlayer(runtime, key, opponent);
      runtime.logger.error?.({ err: error, matchId: record.id }, 'Failed to join match room');
      if (socket.connected) socket.emit('matchmaking_error', { error: 'match_room_failed' });
      return;
    }
    if (runtime.shuttingDown || unavailable(player) || unavailable(opponent)) {
      await cancelCreatedMatch(runtime.shuttingDown ? 'aborted' : 'cancelled');
      if (!runtime.shuttingDown) {
        for (const survivor of [opponent, player].filter((entry) => !unavailable(entry))) {
          requeueConnectedPlayer(runtime, key, survivor);
        }
      }
      return;
    }
    if (findActiveMatchForUser(runtime, player.user.id) || findActiveMatchForUser(runtime, opponent.user.id)) {
      await cancelCreatedMatch();
      socket.emit('matchmaking_error', { error: 'already_in_match' });
      requeueConnectedPlayer(runtime, key, opponent);
      return;
    }

    const serverNow = Date.now();
    const startDelayMs = 750;
    const startsAt = serverNow + startDelayMs;
    const match = {
      id: record.id,
      room,
      seed: record.seed,
      startsAt,
      players: [opponent, player],
      resultReports: new Map(),
      shotSequence: 0,
      finished: false,
      finishing: false,
      finishPromise: null,
    };
    for (const participant of match.players) {
      runtime.completedResults.delete(participant.user.id);
      delete participant.socket.data.lastFinishedPayload;
      participant.socket.data.rateLimitBuckets?.delete('game_event');
      participant.socket.data.rateLimitBuckets?.delete('result_report');
    }
    runtime.activeMatches.set(match.id, match);
    opponent.socket.data.activeMatchId = match.id;
    socket.data.activeMatchId = match.id;

    const notify = (recipient, other, isPlayer1) => recipient.socket.emit('match_found', {
      matchId: match.id,
      room,
      seed: match.seed,
      serverNow,
      startDelayMs,
      startsAt,
      serverTickRate: 20,
      isPlayer1,
      opponentData: {
        username: other.user.username,
        characterId: other.loadout.characterId,
        bulletCodes: other.loadout.bulletCodes,
        bulletCode: other.loadout.bulletCodes[0],
      },
    });
    notify(opponent, player, true);
    notify(player, opponent, false);
  } finally {
    delete socket.data.matchmaking;
    delete opponent.socket.data.matchmaking;
    delete socket.data.matchmakingCancelled;
    delete opponent.socket.data.matchmakingCancelled;
    releaseUsers(runtime, reservedUserIds);
  }
}

async function handleDisconnect(runtime, socket) {
  if (socket.data.matchmaking) socket.data.matchmakingCancelled = true;
  removeFromQueues(runtime, { socketId: socket.id });
  if (runtime.shuttingDown) return;
  const match = findMatchForSocket(runtime, socket);
  if (match && socket.data.explicitLeaveMatchId === match.id) return;
  if (!match || match.finished || match.finishing) return;
  const leaving = match.players.find((entry) => entry.socket?.id === socket.id);
  const remaining = match.players.find((entry) => entry.user.id !== leaving?.user.id);
  if (!leaving || !remaining) return;
  leaving.disconnectedAt = Date.now();
  leaving.disconnectDeadlineAt = leaving.disconnectedAt + runtime.disconnectGraceMs;
  if (remaining.socket?.connected) {
    remaining.socket.emit('opponent_disconnected', { matchId: match.id, graceMs: runtime.disconnectGraceMs });
  }
  scheduleDisconnectResolution(runtime, match, leaving);
}

export async function registerSocket(io, { runtime, authenticateSocket }) {
  io.use(async (socket, next) => {
    try {
      const user = await authenticateSocket(socket);
      if (!user) return next(new Error('login_required'));
      socket.data.user = user;
      next();
    } catch (error) {
      next(error);
    }
  });

  io.on('connection', (socket) => {
    const initialResumePromise = resumeMatch(runtime, socket).catch((error) => {
      runtime.logger.error?.({ err: error, socketId: socket.id }, 'Initial match resume failed');
      return false;
    });
    const afterInitialResume = (handler) => async (payload, respond) => {
      await initialResumePromise;
      return handler(payload, respond);
    };

    safeOn(runtime, socket, 'join_queue', afterInitialResume((payload) => joinQueue(runtime, socket, payload)));
    safeOn(runtime, socket, 'leave_queue', (_payload, respond) => {
      if (socket.data.matchmaking) socket.data.matchmakingCancelled = true;
      removeFromQueues(runtime, { socketId: socket.id });
      socket.emit('queue_left', { ok: true });
      respond({ ok: true });
    });
    safeOn(runtime, socket, 'game_event', afterInitialResume((payload, respond) => {
      handleGameEvent(runtime, socket, payload, respond);
    }));
    safeOn(runtime, socket, 'resume_match', afterInitialResume((payload, respond) => {
      if (!consumeSocketToken(socket, 'resume_match', { capacity: 6, refillPerSecond: 1 })) {
        rejectEvent(respond, 'rate_limited');
        return;
      }
      return resumeRequestedMatch(runtime, socket, payload, respond);
    }));
    safeOn(runtime, socket, 'leave_match', afterInitialResume((payload, respond) => (
      leaveMatch(runtime, socket, payload, respond)
    )));
    safeOn(runtime, socket, 'report_game_over', afterInitialResume((payload, respond) => {
      if (!consumeSocketToken(socket, 'result_report', { capacity: 2, refillPerSecond: 0.1 })) {
        const matchId = isRecord(payload) && validMatchId(payload.matchId) ? payload.matchId : undefined;
        socket.emit('result_rejected', { ...(matchId ? { matchId } : {}), error: 'rate_limited' });
        rejectEvent(respond, 'rate_limited', matchId);
        return;
      }
      return adjudicateGameOverReport(runtime, socket, payload);
    }));
    socket.on('disconnect', () => {
      handleDisconnect(runtime, socket).catch((error) => {
        runtime.logger.error?.({ err: error, socketId: socket.id }, 'Disconnect handler failed');
      });
    });
  });
}
