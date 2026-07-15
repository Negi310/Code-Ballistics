import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { io as createClient } from 'socket.io-client';

import { buildServer, createFixedWindowLimiter } from '../server/index.js';
import { finishMatch } from '../server/matchmaking.js';

const EVENT_TIMEOUT_MS = 1500;

function onceEvent(socket, eventName, timeoutMs = EVENT_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off(eventName, handler);
      reject(new Error(`Timed out waiting for ${eventName}`));
    }, timeoutMs);
    const handler = (payload) => {
      clearTimeout(timeout);
      resolve(payload);
    };
    socket.once(eventName, handler);
  });
}

function expectNoEvent(socket, eventName, durationMs = 120) {
  return new Promise((resolve, reject) => {
    const handler = (payload) => {
      clearTimeout(timeout);
      reject(new Error(`Unexpected ${eventName}: ${JSON.stringify(payload)}`));
    };
    const timeout = setTimeout(() => {
      socket.off(eventName, handler);
      resolve();
    }, durationMs);
    socket.once(eventName, handler);
  });
}

function makeUser(id) {
  return { id, username: `user_${id}`, rating: 1000, wins: 0, losses: 0, draws: 0 };
}

function emitAck(socket, eventName, payload, timeoutMs = EVENT_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Timed out waiting for ${eventName} ack`)), timeoutMs);
    socket.emit(eventName, payload, (response) => {
      clearTimeout(timeout);
      resolve(response);
    });
  });
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function startSocketServer({
  disconnectGraceMs = 100,
  resultReportTimeoutMs = 15000,
  completedResultTtlMs = 5 * 60 * 1000,
  completedResultMaxEntries = 10000,
  corsOrigin = true,
  pool = null,
} = {}) {
  const users = new Map(['a', 'b', 'c'].map((id) => [id, makeUser(id)]));
  const server = await buildServer({
    pool,
    runMigrations: false,
    logger: false,
    corsOrigin,
    disconnectGraceMs,
    resultReportTimeoutMs,
    completedResultTtlMs,
    completedResultMaxEntries,
    authenticateSocket: async (socket) => users.get(socket.handshake.auth.userId) ?? null,
  });
  await server.app.listen({ port: 0, host: '127.0.0.1' });
  const address = server.httpServer.address();
  const url = `http://127.0.0.1:${address.port}`;
  const clients = new Set();

  const newClient = (userId, { autoConnect = true, ...clientOptions } = {}) => {
    const socket = createClient(url, {
      auth: { userId },
      autoConnect,
      forceNew: true,
      reconnection: false,
      transports: ['websocket'],
      ...clientOptions,
    });
    clients.add(socket);
    return socket;
  };

  const connectClient = async (userId, clientOptions = {}) => {
    const socket = newClient(userId, { ...clientOptions, autoConnect: false });
    const connected = onceEvent(socket, 'connect');
    socket.connect();
    await connected;
    return socket;
  };

  const close = async () => {
    for (const client of clients) client.disconnect();
    await server.app.close();
  };

  return { ...server, url, users, newClient, connectClient, close };
}

function joinPair(playerA, playerB, payloadA = {}, payloadB = {}) {
  const foundA = onceEvent(playerA, 'match_found');
  const foundB = onceEvent(playerB, 'match_found');
  playerA.emit('join_queue', { characterId: 'striker', bulletCodes: ['', '', ''], ...payloadA });
  playerB.emit('join_queue', { characterId: 'phantom', bulletCodes: ['', '', ''], ...payloadB });
  return Promise.all([foundA, foundB]);
}

test('認証済み2クライアントのmatch・中継・勝敗・連戦を一貫して処理する', async (t) => {
  const server = await startSocketServer();
  t.after(server.close);
  const [playerA, playerB, outsider] = await Promise.all([
    server.connectClient('a'),
    server.connectClient('b'),
    server.connectClient('c'),
  ]);

  const [matchA, matchB] = await joinPair(playerA, playerB);
  assert.equal(matchA.matchId, matchB.matchId);
  assert.equal(matchA.room, matchB.room);
  assert.equal(typeof matchA.seed, 'string');
  assert.equal(server.runtime.activeMatches.size, 1);
  assert.equal(playerA.connected, true);
  assert.equal(playerB.connected, true);

  const relayedState = onceEvent(playerB, 'game_event');
  playerA.emit('game_event', {
    room: 'attacker-controlled-room-is-ignored',
    type: 'player_state',
    x: 400,
    vx: 2,
    selectedSlot: 0,
    unlockedSlots: 1,
    charge: 10,
    tick: 3,
  });
  assert.deepEqual(await relayedState, {
    room: matchA.room,
    type: 'player_state',
    x: 400,
    vx: 2,
    selectedSlot: 0,
    unlockedSlots: 1,
    charge: 10,
    tick: 3,
  });

  const noInjectedEvent = expectNoEvent(playerB, 'game_event');
  outsider.emit('game_event', { room: matchA.room, type: 'player_fire', slot: 0, x: 100 });
  await noInjectedEvent;

  const invalidReport = onceEvent(playerA, 'result_rejected');
  playerA.emit('client_input', null);
  playerA.emit('game_event', null);
  playerA.emit('report_game_over', null);
  assert.equal((await invalidReport).error, 'invalid_payload');
  const health = await fetch(`${server.url}/health`);
  assert.equal(health.status, 503);

  const outsiderRejection = onceEvent(outsider, 'result_rejected');
  outsider.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'player',
    snapshot: { playerHp: 100, enemyHp: 0 },
  });
  assert.equal((await outsiderRejection).error, 'not_match_participant');

  const pending = onceEvent(playerA, 'result_pending');
  playerA.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'player',
    snapshot: { playerHp: 100, enemyHp: 0 },
  });
  await pending;
  const finishedA = onceEvent(playerA, 'match_finished');
  const finishedB = onceEvent(playerB, 'match_finished');
  playerB.emit('report_game_over', {
    matchId: matchB.matchId,
    winner: 'enemy',
    snapshot: { playerHp: 0, enemyHp: 100 },
  });
  assert.deepEqual(await finishedA, { matchId: matchA.matchId, result: 'win', ratingDelta: 16, rating: 1016 });
  assert.deepEqual(await finishedB, { matchId: matchA.matchId, result: 'loss', ratingDelta: -16, rating: 984 });
  assert.equal(server.runtime.activeMatches.size, 0);

  const [secondA, secondB] = await joinPair(playerA, playerB);
  const secondFinishedA = onceEvent(playerA, 'match_finished');
  const secondFinishedB = onceEvent(playerB, 'match_finished');
  playerA.emit('report_game_over', {
    matchId: secondA.matchId,
    winner: 'enemy',
    snapshot: { playerHp: 0, enemyHp: 100 },
  });
  const [secondResultA, secondResultB] = await Promise.all([secondFinishedA, secondFinishedB]);
  assert.equal(secondResultA.result, 'loss');
  assert.equal(secondResultA.rating, 999);
  assert.equal(secondResultB.result, 'win');
  assert.equal(secondResultB.rating, 1001);
  assert.equal(secondA.matchId, secondB.matchId);
});

test('player_fireはserver採番のseedをackと相手へのrelayにだけ付与する', async (t) => {
  const server = await startSocketServer();
  t.after(server.close);
  const [playerA, playerB, outsider] = await Promise.all([
    server.connectClient('a'),
    server.connectClient('b'),
    server.connectClient('c'),
  ]);
  const [matchA] = await joinPair(playerA, playerB);

  const firstRelay = onceEvent(playerB, 'game_event');
  const first = await emitAck(playerA, 'game_event', {
    type: 'player_fire',
    room: 'client-room-is-ignored',
    slot: 0,
    x: 321,
  });
  assert.deepEqual(first, {
    ok: true,
    matchId: matchA.matchId,
    shotSequence: 1,
    shotSeed: `${matchA.seed}:shot:1`,
  });
  assert.deepEqual(await firstRelay, {
    type: 'player_fire',
    slot: 0,
    x: 321,
    room: matchA.room,
    matchId: matchA.matchId,
    shotSequence: 1,
    shotSeed: `${matchA.seed}:shot:1`,
  });

  const cooldown = await emitAck(playerA, 'game_event', { type: 'player_fire', slot: 0, x: 321 });
  assert.deepEqual(cooldown, { ok: false, matchId: matchA.matchId, error: 'fire_cooldown' });
  const locked = await emitAck(playerA, 'game_event', { type: 'player_fire', slot: 2, x: 321 });
  assert.deepEqual(locked, { ok: false, matchId: matchA.matchId, error: 'slot_locked' });
  assert.equal(server.runtime.activeMatches.get(matchA.matchId).shotSequence, 1);

  const invalid = await emitAck(playerA, 'game_event', { type: 'player_fire', slot: 0, x: null });
  assert.deepEqual(invalid, { ok: false, error: 'invalid_payload' });
  const nullPayload = await emitAck(playerA, 'game_event', null);
  assert.deepEqual(nullPayload, { ok: false, error: 'invalid_payload' });
  const noMatch = await emitAck(outsider, 'game_event', { type: 'player_fire', slot: 0, x: 10 });
  assert.deepEqual(noMatch, { ok: false, error: 'not_in_match' });
  assert.equal(server.runtime.activeMatches.get(matchA.matchId).shotSequence, 1);

  await delay(55);
  const stateRelay = onceEvent(playerB, 'game_event');
  playerA.emit('game_event', {
    type: 'player_state',
    x: 321,
    vx: 0,
    selectedSlot: 2,
    unlockedSlots: 3,
    charge: 0,
    tick: 1,
  });
  await stateRelay;
  const secondRelay = onceEvent(playerB, 'game_event');
  const second = await emitAck(playerA, 'game_event', { type: 'player_fire', slot: 2, x: 322 });
  assert.deepEqual(second, {
    ok: true,
    matchId: matchA.matchId,
    shotSequence: 2,
    shotSeed: `${matchA.seed}:shot:2`,
  });
  assert.equal((await secondRelay).shotSequence, 2);
});

test('game stateとresult reportの過剰送信をsocket単位で制限しclient_inputは中継しない', async (t) => {
  const server = await startSocketServer();
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  const [matchA] = await joinPair(playerA, playerB);

  const stateAcks = await Promise.all(Array.from({ length: 100 }, (_, tick) => (
    emitAck(playerA, 'game_event', {
      type: 'player_state',
      x: 100,
      vx: 0,
      selectedSlot: 0,
      unlockedSlots: 1,
      charge: 0,
      tick,
    })
  )));
  const limitedStates = stateAcks.filter((ack) => ack.ok === false && ack.error === 'rate_limited');
  assert.ok(limitedStates.length >= 40);

  const noLegacyInput = expectNoEvent(playerB, 'client_input', 60);
  playerA.emit('client_input', { tick: 1, moveLeft: true, fire: null, selectSlot: null });
  await noLegacyInput;

  const pending = onceEvent(playerA, 'result_pending');
  playerA.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'player',
    snapshot: { playerHp: 10, enemyHp: 0 },
  });
  await pending;
  const duplicate = onceEvent(playerA, 'result_rejected');
  playerA.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'player',
    snapshot: { playerHp: 10, enemyHp: 0 },
  });
  assert.equal((await duplicate).error, 'duplicate_result_report');
  const rateLimited = onceEvent(playerA, 'result_rejected');
  playerA.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'enemy',
    snapshot: { playerHp: 0, enemyHp: 10 },
  });
  assert.equal((await rateLimited).error, 'rate_limited');
  assert.equal(server.runtime.activeMatches.get(matchA.matchId).resultReports.size, 1);
});

test('leave_matchは参加者の明示退出だけをforfeitとして即時確定し再送を冪等に扱う', async (t) => {
  const server = await startSocketServer({ disconnectGraceMs: 500 });
  t.after(server.close);
  const [playerA, playerB, outsider] = await Promise.all([
    server.connectClient('a'),
    server.connectClient('b'),
    server.connectClient('c'),
  ]);
  const [matchA] = await joinPair(playerA, playerB);

  const hiddenActive = onceEvent(outsider, 'match_cancelled');
  assert.deepEqual(
    await emitAck(outsider, 'resume_match', { matchId: matchA.matchId }),
    { ok: true, matchId: matchA.matchId, status: 'cancelled' },
  );
  assert.deepEqual(await hiddenActive, { matchId: matchA.matchId, reason: 'match_unavailable' });
  assert.deepEqual(
    await emitAck(outsider, 'leave_match', { matchId: matchA.matchId }),
    { ok: false, matchId: matchA.matchId, error: 'not_match_participant' },
  );
  assert.deepEqual(
    await emitAck(playerA, 'leave_match', null),
    { ok: false, error: 'invalid_payload' },
  );

  const finishedA = onceEvent(playerA, 'match_finished');
  const finishedB = onceEvent(playerB, 'match_finished');
  const ack = await emitAck(playerA, 'leave_match', { matchId: matchA.matchId });
  assert.deepEqual(ack, { ok: true, matchId: matchA.matchId, status: 'forfeited' });
  const [resultA, resultB] = await Promise.all([finishedA, finishedB]);
  assert.equal(resultA.result, 'forfeit');
  assert.equal(resultB.result, 'win');
  assert.equal(resultA.ratingDelta + resultB.ratingDelta, 0);
  assert.equal(server.runtime.activeMatches.size, 0);
  assert.equal(server.runtime.disconnectTimers.size, 0);

  assert.deepEqual(
    await emitAck(playerA, 'leave_match', { matchId: matchA.matchId }),
    {
      ok: true,
      matchId: matchA.matchId,
      status: 'already_finished',
      alreadyFinished: true,
    },
  );
  playerA.disconnect();
  await delay(30);
  assert.equal(server.runtime.disconnectTimers.size, 0);
});

test('双方が自分の勝利を報告した場合はdispute drawとしてゼロサム確定する', async (t) => {
  const server = await startSocketServer();
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  const [matchA] = await joinPair(playerA, playerB);

  const pending = onceEvent(playerA, 'result_pending');
  playerA.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'player',
    snapshot: { playerHp: 50, enemyHp: 0 },
  });
  await pending;

  const duplicateRejected = onceEvent(playerA, 'result_rejected');
  playerA.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'enemy',
    snapshot: { playerHp: 0, enemyHp: 50 },
  });
  assert.deepEqual(await duplicateRejected, {
    matchId: matchA.matchId,
    error: 'duplicate_result_report',
  });
  assert.equal(
    server.runtime.activeMatches.get(matchA.matchId).resultReports.get('a').claimedWinnerUserId,
    'a',
  );

  const disputedA = onceEvent(playerA, 'result_disputed');
  const disputedB = onceEvent(playerB, 'result_disputed');
  const finishedA = onceEvent(playerA, 'match_finished');
  const finishedB = onceEvent(playerB, 'match_finished');
  playerB.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'player',
    snapshot: { playerHp: 40, enemyHp: 0 },
  });
  await Promise.all([disputedA, disputedB]);
  const [resultA, resultB] = await Promise.all([finishedA, finishedB]);
  assert.equal(resultA.result, 'draw');
  assert.equal(resultB.result, 'draw');
  assert.equal(resultA.ratingDelta + resultB.ratingDelta, 0);
  assert.equal(server.runtime.activeMatches.size, 0);
});

test('invalid result reject後はstatus確認とforfeitでactive matchを確実に終了できる', async (t) => {
  const server = await startSocketServer();
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  const [matchA] = await joinPair(playerA, playerB);

  const rejected = onceEvent(playerA, 'result_rejected');
  playerA.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'player',
    snapshot: { playerHp: 100, enemyHp: 100 },
  });
  assert.equal((await rejected).error, 'invalid_game_over_snapshot');
  assert.deepEqual(
    await emitAck(playerA, 'resume_match', { matchId: matchA.matchId }),
    { ok: true, matchId: matchA.matchId, status: 'active' },
  );

  const finishedA = onceEvent(playerA, 'match_finished');
  const finishedB = onceEvent(playerB, 'match_finished');
  await emitAck(playerA, 'leave_match', { matchId: matchA.matchId });
  assert.equal((await finishedA).result, 'forfeit');
  assert.equal((await finishedB).result, 'win');
  assert.equal(server.runtime.activeMatches.size, 0);
});

test('片側だけの自己勝利報告はtimeout後にdrawへ確定する', async (t) => {
  const server = await startSocketServer({ resultReportTimeoutMs: 40 });
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  const [matchA] = await joinPair(playerA, playerB);

  const pending = onceEvent(playerA, 'result_pending');
  const finishedA = onceEvent(playerA, 'match_finished');
  const finishedB = onceEvent(playerB, 'match_finished');
  playerA.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'player',
    snapshot: { playerHp: 1, enemyHp: 0 },
  });
  await pending;
  const [resultA, resultB] = await Promise.all([finishedA, finishedB]);
  assert.equal(resultA.result, 'draw');
  assert.equal(resultB.result, 'draw');
  assert.equal(resultA.ratingDelta + resultB.ratingDelta, 0);
  assert.equal(server.runtime.resultTimers.size, 0);
});

test('双方が切断したmatchは勝敗やratingを付けずabandonする', async (t) => {
  const statuses = [];
  const database = {
    async query(sql, values = []) {
      if (/insert into matches/i.test(sql)) {
        return { rows: [{ id: '00000000-0000-4000-8000-000000000003', seed: '789' }] };
      }
      if (/update matches/i.test(sql)) {
        statuses.push(values[1]);
        return { rows: [], rowCount: 1 };
      }
      throw new Error(`Unexpected query: ${sql}`);
    },
  };
  const server = await startSocketServer({ disconnectGraceMs: 40, pool: database });
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  const [matchA] = await joinPair(playerA, playerB);
  const match = server.runtime.activeMatches.get(matchA.matchId);
  const initialRatings = match.players.map((player) => player.user.rating);

  playerA.disconnect();
  playerB.disconnect();
  await delay(100);

  assert.equal(server.runtime.activeMatches.size, 0);
  assert.equal(server.runtime.disconnectTimers.size, 0);
  assert.deepEqual(match.players.map((player) => player.user.rating), initialRatings);
  assert.deepEqual(match.players.map((player) => player.user.wins), [0, 0]);
  assert.deepEqual(match.players.map((player) => player.user.losses), [0, 0]);
  assert.deepEqual(statuses, ['abandoned']);
});

test('Socket.IO handshakeは許可Originまたはsame-originだけを受け入れる', async (t) => {
  const server = await startSocketServer({ corsOrigin: false });
  t.after(server.close);

  const rejected = server.newClient('a', {
    autoConnect: false,
    extraHeaders: { Origin: 'https://evil.example' },
  });
  const connectError = onceEvent(rejected, 'connect_error');
  rejected.connect();
  await connectError;
  assert.equal(rejected.connected, false);

  const wrongScheme = server.newClient('a', {
    autoConnect: false,
    extraHeaders: { Origin: server.url.replace('http://', 'https://') },
  });
  const wrongSchemeError = onceEvent(wrongScheme, 'connect_error');
  wrongScheme.connect();
  await wrongSchemeError;
  assert.equal(wrongScheme.connected, false);

  const accepted = await server.connectClient('a', {
    extraHeaders: { Origin: server.url },
  });
  assert.equal(accepted.connected, true);
});

test('明示CORS Originがある場合はsame-host fallbackを使わず完全一致だけ許可する', async (t) => {
  const allowedOrigin = 'https://allowed.example';
  const server = await startSocketServer({ corsOrigin: [allowedOrigin] });
  t.after(server.close);

  const allowed = await server.connectClient('a', { extraHeaders: { Origin: allowedOrigin } });
  assert.equal(allowed.connected, true);

  const implicitSameHost = server.newClient('b', {
    autoConnect: false,
    extraHeaders: { Origin: server.url },
  });
  const connectError = onceEvent(implicitSameHost, 'connect_error');
  implicitSameHost.connect();
  await connectError;
  assert.equal(implicitSameHost.connected, false);
});

test('瞬断したプレイヤーは猶予内の再接続で同じmatchへ復帰する', async (t) => {
  const server = await startSocketServer({ disconnectGraceMs: 250 });
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  const [matchA] = await joinPair(playerA, playerB);

  const disconnected = onceEvent(playerB, 'opponent_disconnected');
  playerA.disconnect();
  assert.equal((await disconnected).graceMs, 250);

  const resumedPlayerA = server.newClient('a', { autoConnect: false });
  const resumed = onceEvent(resumedPlayerA, 'match_resumed');
  const alreadyMatched = onceEvent(resumedPlayerA, 'matchmaking_error');
  const connected = onceEvent(resumedPlayerA, 'connect');
  resumedPlayerA.once('connect', () => {
    resumedPlayerA.emit('join_queue', { characterId: 'striker' });
  });
  resumedPlayerA.connect();
  await connected;
  assert.deepEqual(
    await emitAck(resumedPlayerA, 'resume_match', { matchId: matchA.matchId }),
    { ok: true, matchId: matchA.matchId, status: 'active' },
  );
  const resumeData = await resumed;
  assert.equal(resumeData.matchId, matchA.matchId);
  assert.equal(resumeData.room, matchA.room);
  assert.equal(resumeData.seed, matchA.seed);
  assert.equal(typeof resumeData.serverNow, 'number');
  assert.equal(typeof resumeData.startDelayMs, 'number');
  assert.equal(typeof resumeData.startsAt, 'number');
  assert.equal(resumeData.serverTickRate, 20);
  assert.equal(typeof resumeData.isPlayer1, 'boolean');
  assert.equal(resumeData.opponentData.username, 'user_b');
  assert.equal((await alreadyMatched).error, 'already_in_match');
  assert.equal(server.runtime.activeMatches.size, 1);
  await expectNoEvent(playerB, 'match_finished', 300);

  const finishedA = onceEvent(resumedPlayerA, 'match_finished');
  const finishedB = onceEvent(playerB, 'match_finished');
  resumedPlayerA.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'enemy',
    snapshot: { playerHp: 0, enemyHp: 100 },
  });
  assert.equal((await finishedA).result, 'loss');
  assert.equal((await finishedB).result, 'win');
});

test('disconnect中にbufferされたresult reportは初期resume完了後に本人の報告として処理する', async (t) => {
  const server = await startSocketServer({ disconnectGraceMs: 500 });
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  const [matchA] = await joinPair(playerA, playerB);
  const disconnected = onceEvent(playerB, 'opponent_disconnected');
  playerA.disconnect();
  await disconnected;

  const noRejection = expectNoEvent(playerA, 'result_rejected', 120);
  const resumed = onceEvent(playerA, 'match_resumed');
  const finishedA = onceEvent(playerA, 'match_finished');
  const finishedB = onceEvent(playerB, 'match_finished');
  playerA.emit('report_game_over', {
    matchId: matchA.matchId,
    winner: 'enemy',
    snapshot: { playerHp: 0, enemyHp: 100 },
  });
  playerA.connect();

  assert.equal((await resumed).matchId, matchA.matchId);
  assert.equal((await finishedA).result, 'loss');
  assert.equal((await finishedB).result, 'win');
  await noRejection;
  assert.equal(server.runtime.activeMatches.size, 0);
});

test('disconnect決着後のoffline本人へ再接続時に個人向け結果を再送する', async (t) => {
  const server = await startSocketServer({
    disconnectGraceMs: 35,
    completedResultTtlMs: 1000,
    completedResultMaxEntries: 10,
  });
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  const [matchA] = await joinPair(playerA, playerB);

  const winnerFinished = onceEvent(playerB, 'match_finished');
  playerA.disconnect();
  assert.equal((await winnerFinished).result, 'win');
  assert.equal(server.runtime.activeMatches.size, 0);
  assert.equal(server.runtime.completedResults.size, 2);
  const cached = server.runtime.completedResults.get('a');
  assert.deepEqual(cached.payload, {
    matchId: matchA.matchId,
    result: 'disconnect',
    ratingDelta: -16,
    rating: 984,
  });
  assert.deepEqual(Object.keys(cached.payload).sort(), ['matchId', 'rating', 'ratingDelta', 'result']);

  const resumedPlayerA = server.newClient('a', { autoConnect: false });
  const replayedResult = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timed out waiting for replayed match_finished')), EVENT_TIMEOUT_MS);
    resumedPlayerA.once('connect', () => {
      resumedPlayerA.once('match_finished', (payload) => {
        clearTimeout(timeout);
        resolve(payload);
      });
      resumedPlayerA.emit('resume_match', { matchId: matchA.matchId });
    });
  });
  resumedPlayerA.connect();
  assert.deepEqual(await replayedResult, cached.payload);
  assert.deepEqual(
    await emitAck(resumedPlayerA, 'leave_match', { matchId: matchA.matchId }),
    {
      ok: true,
      matchId: matchA.matchId,
      status: 'already_finished',
      alreadyFinished: true,
    },
  );

  await server.app.close();
  assert.equal(server.runtime.completedResults.size, 0);
});

test('match_found直後のterminal pushをlistener未装着で逃しても明示取得できる', async (t) => {
  const server = await startSocketServer();
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  const [matchA] = await joinPair(playerA, playerB);

  const forfeiterFinished = onceEvent(playerB, 'match_finished');
  await emitAck(playerB, 'leave_match', { matchId: matchA.matchId });
  assert.equal((await forfeiterFinished).result, 'forfeit');
  assert.equal(server.runtime.activeMatches.size, 0);
  assert.equal(server.runtime.completedResults.has('a'), true);

  // Battle画面がmountしてterminal listenerを付けた後の明示要求を再現する。
  const recovered = onceEvent(playerA, 'match_finished');
  assert.deepEqual(
    await emitAck(playerA, 'resume_match', { matchId: matchA.matchId }),
    { ok: true, matchId: matchA.matchId, status: 'finished' },
  );
  const result = await recovered;
  assert.equal(result.result, 'win');
  assert.equal(server.runtime.completedResults.has('a'), false);

  playerA.disconnect();
  const secondConnection = await server.connectClient('a');
  const noStaleReplay = expectNoEvent(secondConnection, 'match_finished', 60);
  const cancelled = onceEvent(secondConnection, 'match_cancelled');
  assert.deepEqual(
    await emitAck(secondConnection, 'resume_match', { matchId: matchA.matchId }),
    { ok: true, matchId: matchA.matchId, status: 'cancelled' },
  );
  await Promise.all([noStaleReplay, cancelled]);
});

test('process restart後もDBを本人のmatchIdとuserIdで照合してterminal状態を返す', async (t) => {
  const completedMatchId = '00000000-0000-4000-8000-000000000011';
  const abortedMatchId = '00000000-0000-4000-8000-000000000012';
  const unknownMatchId = '00000000-0000-4000-8000-000000000013';
  const database = {
    async query(sql, values = []) {
      if (!/from matches m/i.test(sql)) throw new Error(`Unexpected query: ${sql}`);
      const [matchId, userId] = values;
      if (matchId === completedMatchId && userId === 'a') {
        return {
          rows: [{ status: 'disconnect', result: 'disconnect', rating_delta: -16, rating_after: 984 }],
        };
      }
      if (matchId === abortedMatchId && userId === 'a') {
        return { rows: [{ status: 'aborted', result: null, rating_delta: null, rating_after: null }] };
      }
      return { rows: [] };
    },
  };
  const server = await startSocketServer({ pool: database });
  t.after(server.close);
  const [playerA, outsider] = await Promise.all([server.connectClient('a'), server.connectClient('c')]);
  assert.equal(server.runtime.activeMatches.size, 0);
  assert.equal(server.runtime.completedResults.size, 0);

  const completed = onceEvent(playerA, 'match_finished');
  assert.deepEqual(
    await emitAck(playerA, 'resume_match', { matchId: completedMatchId }),
    { ok: true, matchId: completedMatchId, status: 'finished' },
  );
  assert.deepEqual(await completed, {
    matchId: completedMatchId,
    result: 'disconnect',
    ratingDelta: -16,
    rating: 984,
  });

  const aborted = onceEvent(playerA, 'match_cancelled');
  assert.deepEqual(
    await emitAck(playerA, 'resume_match', { matchId: abortedMatchId }),
    { ok: true, matchId: abortedMatchId, status: 'cancelled' },
  );
  assert.deepEqual(await aborted, { matchId: abortedMatchId, reason: 'aborted' });

  const unknown = onceEvent(playerA, 'match_cancelled');
  await emitAck(playerA, 'resume_match', { matchId: unknownMatchId });
  assert.deepEqual(await unknown, { matchId: unknownMatchId, reason: 'match_unavailable' });

  const notParticipant = onceEvent(outsider, 'match_cancelled');
  await emitAck(outsider, 'resume_match', { matchId: completedMatchId });
  assert.deepEqual(await notParticipant, { matchId: completedMatchId, reason: 'match_unavailable' });
});

test('再接続と決着transactionが競合してもactive resumeより確定結果を優先する', async (t) => {
  const server = await startSocketServer({ disconnectGraceMs: 1000 });
  let releaseFinish;
  const finishGate = new Promise((resolve) => { releaseFinish = resolve; });
  t.after(async () => {
    releaseFinish();
    await server.close();
  });
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  const [matchA] = await joinPair(playerA, playerB);
  const disconnected = onceEvent(playerB, 'opponent_disconnected');
  playerA.disconnect();
  await disconnected;

  const match = server.runtime.activeMatches.get(matchA.matchId);
  const persistedUsers = new Map(match.players.map((player) => [player.user.id, { ...player.user }]));
  let notifyMatchUpdate;
  const matchUpdateStarted = new Promise((resolve) => { notifyMatchUpdate = resolve; });
  const client = {
    async query(sql, values = []) {
      if (sql === 'begin' || sql === 'commit' || /insert into match_participants/i.test(sql)) {
        return { rows: [], rowCount: 1 };
      }
      if (/select id, username, rating, wins, losses, draws/i.test(sql)) {
        return { rows: [...persistedUsers.values()].map((user) => ({ ...user })) };
      }
      if (/update matches/i.test(sql)) {
        notifyMatchUpdate();
        await finishGate;
        return { rows: [], rowCount: 1 };
      }
      if (/update users/i.test(sql)) {
        const [userId, ratingDelta, wins, losses, draws] = values;
        const current = persistedUsers.get(userId);
        const updated = {
          ...current,
          rating: current.rating + ratingDelta,
          wins: current.wins + wins,
          losses: current.losses + losses,
          draws: current.draws + draws,
        };
        persistedUsers.set(userId, updated);
        return { rows: [{ ...updated }], rowCount: 1 };
      }
      if (sql === 'rollback') return { rows: [] };
      throw new Error(`Unexpected query: ${sql}`);
    },
    release() {},
  };
  server.runtime.database = { connect: async () => client };
  const finishing = finishMatch(server.runtime, matchA.matchId, 'b', 'disconnect');
  await matchUpdateStarted;

  const resumedPlayerA = server.newClient('a', { autoConnect: false });
  let resumed = false;
  resumedPlayerA.on('match_resumed', () => { resumed = true; });
  const connected = onceEvent(resumedPlayerA, 'connect');
  const replayed = onceEvent(resumedPlayerA, 'match_finished');
  resumedPlayerA.connect();
  await connected;
  const resumeAck = emitAck(resumedPlayerA, 'resume_match', { matchId: matchA.matchId });
  await delay(15);
  assert.equal(resumed, false);

  releaseFinish();
  await finishing;
  assert.deepEqual(await resumeAck, { ok: true, matchId: matchA.matchId, status: 'finished' });
  assert.deepEqual(await replayed, {
    matchId: matchA.matchId,
    result: 'disconnect',
    ratingDelta: -16,
    rating: 984,
  });
  assert.equal(resumed, false);
  assert.equal(server.runtime.activeMatches.size, 0);
});

test('offline結果cacheは最大件数とTTLを超えて保持しない', async (t) => {
  const server = await startSocketServer({
    disconnectGraceMs: 20,
    completedResultTtlMs: 100,
    completedResultMaxEntries: 2,
  });
  t.after(server.close);
  const [playerA, playerB, playerC] = await Promise.all([
    server.connectClient('a'),
    server.connectClient('b'),
    server.connectClient('c'),
  ]);

  await joinPair(playerA, playerB);
  const firstFinished = onceEvent(playerB, 'match_finished');
  playerA.disconnect();
  await firstFinished;
  assert.deepEqual([...server.runtime.completedResults.keys()], ['a', 'b']);

  await joinPair(playerB, playerC);
  const secondFinished = onceEvent(playerC, 'match_finished');
  playerB.disconnect();
  await secondFinished;
  assert.equal(server.runtime.completedResults.size, 2);
  assert.deepEqual([...server.runtime.completedResults.keys()], ['b', 'c']);

  const expiredMatchId = server.runtime.completedResults.get('b').payload.matchId;
  await delay(120);
  const reconnectedB = server.newClient('b', { autoConnect: false });
  const noExpiredReplay = expectNoEvent(reconnectedB, 'match_finished', 80);
  const connected = onceEvent(reconnectedB, 'connect');
  reconnectedB.connect();
  await connected;
  const cancelled = onceEvent(reconnectedB, 'match_cancelled');
  assert.deepEqual(
    await emitAck(reconnectedB, 'resume_match', { matchId: expiredMatchId }),
    { ok: true, matchId: expiredMatchId, status: 'cancelled' },
  );
  await cancelled;
  await noExpiredReplay;
  assert.equal(server.runtime.completedResults.size, 0);
});

test('private queueの再参加と退出で空queue keyを残さない', async (t) => {
  const server = await startSocketServer();
  t.after(server.close);
  const player = await server.connectClient('a');

  for (let index = 0; index < 20; index++) {
    const waiting = onceEvent(player, 'queue_waiting');
    player.emit('join_queue', { passphrase: `room-${index}` });
    await waiting;
    assert.equal(server.runtime.waitingQueues.size, 1);
  }
  const left = onceEvent(player, 'queue_left');
  player.emit('leave_queue');
  await left;
  assert.equal(server.runtime.waitingQueues.size, 0);
});

test('match作成中のleave_queueはmatching cancelとして扱いmatch_foundを送らない', async (t) => {
  let notifyInsertStarted;
  let releaseInsert;
  const insertStarted = new Promise((resolve) => { notifyInsertStarted = resolve; });
  const insertRelease = new Promise((resolve) => { releaseInsert = resolve; });
  const statuses = [];
  const database = {
    async query(sql, values) {
      if (/insert into matches/i.test(sql)) {
        notifyInsertStarted();
        await insertRelease;
        return { rows: [{ id: '00000000-0000-4000-8000-000000000001', seed: '123' }] };
      }
      if (/update matches/i.test(sql)) {
        statuses.push(values[1]);
        return { rows: [], rowCount: 1 };
      }
      throw new Error(`Unexpected query: ${sql}`);
    },
  };
  const server = await startSocketServer({ pool: database });
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);

  const initialWaiting = onceEvent(playerA, 'queue_waiting');
  playerA.emit('join_queue', {});
  await initialWaiting;
  const requeued = onceEvent(playerA, 'queue_waiting');
  playerB.emit('join_queue', {});
  await insertStarted;

  assert.deepEqual(await emitAck(playerB, 'leave_queue', null), { ok: true });
  const noMatchA = expectNoEvent(playerA, 'match_found', 150);
  const noMatchB = expectNoEvent(playerB, 'match_found', 150);
  releaseInsert();
  await requeued;
  await Promise.all([noMatchA, noMatchB]);

  assert.deepEqual(statuses, ['cancelled']);
  assert.equal(server.runtime.activeMatches.size, 0);
  assert.equal(server.runtime.waitingQueues.get('public')?.length, 1);
});

test('health endpointはDB readynessを反映する', async () => {
  const readyDatabase = { query: async () => ({ rows: [{ '?column?': 1 }] }) };
  const readyServer = await buildServer({ pool: readyDatabase, runMigrations: false, logger: false });
  const readyResponse = await readyServer.app.inject({ method: 'GET', url: '/health' });
  assert.equal(readyResponse.statusCode, 200);
  assert.deepEqual(readyResponse.json(), { ok: true, database: 'ready' });
  await readyServer.app.close();

  const failedDatabase = { query: async () => { throw new Error('db_down'); } };
  const failedServer = await buildServer({ pool: failedDatabase, runMigrations: false, logger: false });
  const failedResponse = await failedServer.app.inject({ method: 'GET', url: '/health' });
  assert.equal(failedResponse.statusCode, 503);
  assert.deepEqual(failedResponse.json(), { ok: false, database: 'unavailable' });
  await failedServer.app.close();
});

test('registerはuserとhash済みsessionを同じtransactionでcommitする', async () => {
  const statements = [];
  let released = false;
  const client = {
    async query(sql, values = []) {
      statements.push({ sql, values });
      if (/insert into users/i.test(sql)) {
        return { rows: [makeUser('registered')] };
      }
      if (/insert into sessions/i.test(sql)) return { rows: [], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
    release() {
      released = true;
    },
  };
  const database = {
    connect: async () => client,
    query: async () => ({ rows: [] }),
  };
  const server = await buildServer({ pool: database, runMigrations: false, logger: false });
  const response = await server.app.inject({
    method: 'POST',
    url: '/api/accounts/register',
    payload: { username: 'registered', password: 'strong-password' },
  });

  assert.equal(response.statusCode, 200);
  assert.equal(statements[0].sql, 'begin');
  assert.equal(statements.at(-1).sql, 'commit');
  const sessionInsert = statements.find(({ sql }) => /insert into sessions/i.test(sql));
  assert.match(sessionInsert.sql, /sessions \(token_hash, user_id, expires_at\)/i);
  const rawToken = String(response.headers['set-cookie']).match(/cb_session=([^;]+)/)?.[1];
  assert.ok(rawToken);
  assert.equal(
    sessionInsert.values[0],
    crypto.createHash('sha256').update(rawToken).digest('hex'),
  );
  assert.notEqual(sessionInsert.values[0], rawToken);
  assert.equal(released, true);
  await server.app.close();
});

test('registerのsession作成に失敗した場合はuser作成もrollbackする', async () => {
  const statements = [];
  let released = false;
  const client = {
    async query(sql) {
      statements.push(sql);
      if (/insert into users/i.test(sql)) return { rows: [makeUser('rollback')] };
      if (/insert into sessions/i.test(sql)) throw new Error('session_insert_failed');
      return { rows: [] };
    },
    release() {
      released = true;
    },
  };
  const server = await buildServer({
    pool: { connect: async () => client, query: async () => ({ rows: [] }) },
    runMigrations: false,
    logger: false,
  });
  const response = await server.app.inject({
    method: 'POST',
    url: '/api/accounts/register',
    payload: { username: 'rollback', password: 'strong-password' },
  });

  assert.equal(response.statusCode, 500);
  assert.equal(statements[0], 'begin');
  assert.equal(statements.at(-1), 'rollback');
  assert.equal(statements.includes('commit'), false);
  assert.equal(released, true);
  await server.app.close();
});

test('closeはactive matchをabortしてからSocket.IO transportを閉じる', async (t) => {
  const statuses = [];
  let clientsConnected = () => false;
  let connectedWhenAborted = false;
  const database = {
    async query(sql, values = []) {
      if (/insert into matches/i.test(sql)) {
        return { rows: [{ id: '00000000-0000-4000-8000-000000000002', seed: '456' }] };
      }
      if (/update matches/i.test(sql)) {
        statuses.push(values[1]);
        connectedWhenAborted = clientsConnected();
        await delay(10);
        return { rows: [], rowCount: 1 };
      }
      throw new Error(`Unexpected query: ${sql}`);
    },
  };
  const server = await startSocketServer({ pool: database });
  t.after(server.close);
  const [playerA, playerB] = await Promise.all([server.connectClient('a'), server.connectClient('b')]);
  await joinPair(playerA, playerB);
  clientsConnected = () => playerA.connected && playerB.connected;

  const disconnectedA = onceEvent(playerA, 'disconnect');
  const disconnectedB = onceEvent(playerB, 'disconnect');
  await server.app.close();
  await Promise.all([disconnectedA, disconnectedB]);

  assert.deepEqual(statuses, ['aborted']);
  assert.equal(connectedWhenAborted, true);
  assert.equal(playerA.connected, false);
  assert.equal(playerB.connected, false);
  assert.equal(server.runtime.shuttingDown, true);
  assert.equal(server.runtime.activeMatches.size, 0);
});

test('login/register endpointは高コスト認証処理をIP単位で制限する', async () => {
  const database = { query: async () => ({ rows: [] }) };
  const server = await buildServer({ pool: database, runMigrations: false, logger: false });
  for (let attempt = 0; attempt < 10; attempt++) {
    const response = await server.app.inject({
      method: 'POST',
      url: '/api/accounts/login',
      payload: { username: 'tester', password: 'invalid-password' },
    });
    assert.equal(response.statusCode, 401);
  }
  const limited = await server.app.inject({
    method: 'POST',
    url: '/api/accounts/login',
    payload: { username: 'tester', password: 'invalid-password' },
  });
  assert.equal(limited.statusCode, 429);
  assert.equal(limited.json().error, 'rate_limited');
  assert.ok(Number(limited.headers['retry-after']) >= 1);
  await server.app.close();
});

test('認証IP limiterは追跡keyをhard capし期限後にpurgeして再利用する', () => {
  let now = 0;
  const limiter = createFixedWindowLimiter({
    max: 1,
    windowMs: 1000,
    maxEntries: 2,
    clock: () => now,
  });

  assert.equal(limiter.consume('ip-a').allowed, true);
  assert.equal(limiter.consume('ip-a').allowed, false);
  assert.equal(limiter.consume('ip-b').allowed, true);
  assert.equal(limiter.trackedKeyCount, 2);

  // Further unique IPs use one shared overflow window instead of growing the Map.
  assert.equal(limiter.consume('ip-c').allowed, true);
  assert.equal(limiter.consume('ip-d').allowed, false);
  for (let index = 0; index < 100; index++) {
    assert.equal(limiter.consume(`flood-${index}`).allowed, false);
  }
  assert.equal(limiter.trackedKeyCount, 2);

  now = 1001;
  assert.equal(limiter.consume('ip-c').allowed, true);
  assert.equal(limiter.trackedKeyCount, 1);
  assert.equal(limiter.consume('ip-a').allowed, true);
  assert.equal(limiter.trackedKeyCount, 2);
  assert.equal(limiter.consume('new-overflow').allowed, true);
  assert.equal(limiter.consume('another-overflow').allowed, false);
  assert.equal(limiter.trackedKeyCount, 2);
});
