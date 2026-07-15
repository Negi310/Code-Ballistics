import assert from 'node:assert/strict';
import test from 'node:test';

import { createMatchmakingSession, localizeMatchStart } from '../src/network/matchmakingSession.ts';

class FakeSocket {
  constructor({ connected = false } = {}) {
    this.calls = [];
    this.handlers = new Map();
    this.connected = connected;
  }

  connect() {
    this.calls.push(['connect']);
  }

  disconnect() {
    this.calls.push(['disconnect']);
    this.connected = false;
  }

  emit(event, payload) {
    this.calls.push(['emit', event, payload]);
  }

  on(event, handler) {
    const handlers = this.handlers.get(event) ?? new Set();
    handlers.add(handler);
    this.handlers.set(event, handlers);
  }

  off(event, handler) {
    this.calls.push(['off', event, handler]);
    this.handlers.get(event)?.delete(handler);
  }

  dispatch(event, payload) {
    for (const handler of [...(this.handlers.get(event) ?? [])]) {
      handler(payload);
    }
  }

  listenerCount(event) {
    return this.handlers.get(event)?.size ?? 0;
  }

  connectTransport() {
    this.connected = true;
    this.dispatch('connect');
  }

  disconnectTransport() {
    this.connected = false;
    this.dispatch('disconnect', 'transport close');
  }
}

function createSession(socket, overrides = {}) {
  return createMatchmakingSession({
    socket,
    playerData: { characterId: 'striker', bulletCodes: ['', '', ''], passphrase: '' },
    onMatchFound: () => {},
    onConnectError: () => {},
    onMatchmakingError: () => {},
    ...overrides,
  });
}

test('match_found後のcleanupはsocketを切断せず、登録したhandlerだけを外す', () => {
  const socket = new FakeSocket();
  const unrelatedHandler = () => {};
  const match = {
    matchId: 'match-1',
    room: 'match:match-1',
    opponentData: { characterId: 'striker' },
  };
  let receivedMatch = null;

  socket.on('match_found', unrelatedHandler);
  const session = createSession(socket, {
    onMatchFound: (payload) => {
      receivedMatch = payload;
    },
  });

  session.start();
  socket.dispatch('match_found', match);
  session.dispose();

  assert.deepEqual(receivedMatch, match);
  assert.equal(socket.listenerCount('match_found'), 1);
  assert.equal(socket.handlers.get('match_found').has(unrelatedHandler), true);
  assert.equal(socket.calls.some(([call]) => call === 'disconnect'), false);
  assert.equal(socket.calls.some(([call, event]) => call === 'emit' && event === 'leave_queue'), false);
  assert.equal(socket.calls.some(([call, event, handler]) => call === 'off' && event === 'match_found' && handler === undefined), false);
});

test('キャンセルはleave_queueを送ってからdisconnectし、他のhandlerを残す', () => {
  const socket = new FakeSocket();
  const unrelatedHandlers = {
    match_found: () => {},
    connect_error: () => {},
    matchmaking_error: () => {},
  };
  for (const [event, handler] of Object.entries(unrelatedHandlers)) {
    socket.on(event, handler);
  }
  const session = createSession(socket);

  session.start();
  session.cancel();
  session.dispose();

  const leaveQueueIndex = socket.calls.findIndex(([call, event]) => call === 'emit' && event === 'leave_queue');
  const disconnectIndex = socket.calls.findIndex(([call]) => call === 'disconnect');
  assert.ok(leaveQueueIndex >= 0);
  assert.ok(disconnectIndex > leaveQueueIndex);
  assert.equal(socket.calls.filter(([call, event]) => call === 'emit' && event === 'leave_queue').length, 1);
  assert.equal(socket.calls.filter(([call]) => call === 'disconnect').length, 1);
  for (const [event, handler] of Object.entries(unrelatedHandlers)) {
    assert.equal(socket.listenerCount(event), 1);
    assert.equal(socket.handlers.get(event).has(handler), true);
  }
});

test('検索中のcleanupもキャンセルとしてleave_queueとdisconnectを一度だけ行う', () => {
  const socket = new FakeSocket();
  const session = createSession(socket);

  session.start();
  session.dispose();
  session.dispose();

  assert.equal(socket.calls.filter(([call, event]) => call === 'emit' && event === 'leave_queue').length, 1);
  assert.equal(socket.calls.filter(([call]) => call === 'disconnect').length, 1);
});

test('初回未接続ではbuffered joinを送らず、接続と再接続ごとに一度だけqueueへ入り直す', () => {
  const socket = new FakeSocket();
  const session = createSession(socket);

  session.start();
  assert.equal(socket.calls.filter(([call]) => call === 'connect').length, 1);
  assert.equal(socket.calls.filter(([call, event]) => call === 'emit' && event === 'join_queue').length, 0);

  socket.connectTransport();
  socket.dispatch('connect');
  assert.equal(socket.calls.filter(([call, event]) => call === 'emit' && event === 'join_queue').length, 1);

  socket.disconnectTransport();
  socket.connectTransport();
  assert.equal(socket.calls.filter(([call, event]) => call === 'emit' && event === 'join_queue').length, 2);
});

test('開始時に接続済みならconnectを重ねずjoin_queueを一度だけ送る', () => {
  const socket = new FakeSocket({ connected: true });
  const session = createSession(socket);

  session.start();
  socket.dispatch('connect');

  assert.equal(socket.calls.filter(([call]) => call === 'connect').length, 0);
  assert.equal(socket.calls.filter(([call, event]) => call === 'emit' && event === 'join_queue').length, 1);
});

test('cancel、dispose、match_found後の再接続ではqueueへ戻らない', () => {
  const scenarios = [
    (session) => session.cancel(),
    (session) => session.dispose(),
    (session, socket) => {
      void session;
      socket.dispatch('match_found', {
        matchId: 'match-1',
        room: 'match:match-1',
        seed: 'seed-1',
        isPlayer1: true,
        startsAt: Date.now(),
        opponentData: { characterId: 'striker' },
      });
    },
  ];

  for (const endSession of scenarios) {
    const socket = new FakeSocket({ connected: true });
    const session = createSession(socket);
    session.start();
    endSession(session, socket);
    socket.disconnectTransport();
    socket.connectTransport();

    assert.equal(
      socket.calls.filter(([call, event]) => call === 'emit' && event === 'join_queue').length,
      1,
    );
  }
});

test('失われたmatch_foundは再接続時のmatch_resumedで通常のmatch成立として復旧する', () => {
  const socket = new FakeSocket();
  const resumedMatch = {
    matchId: 'match-resumed',
    room: 'match:match-resumed',
    seed: 'seed-resumed',
    serverNow: 1_000,
    startDelayMs: 0,
    startsAt: 1_000,
    isPlayer1: true,
    opponentData: { characterId: 'striker' },
  };
  const received = [];
  const errors = [];
  const session = createSession(socket, {
    onMatchFound: (payload) => received.push(payload),
    onMatchmakingError: (payload) => errors.push(payload),
  });

  session.start();
  socket.connectTransport();
  socket.disconnectTransport();
  socket.connectTransport();
  socket.dispatch('match_resumed', resumedMatch);
  // The queued join may subsequently receive already_in_match, but the resumed
  // match has already won the race and detached matchmaking error listeners.
  socket.dispatch('matchmaking_error', { error: 'already_in_match' });

  assert.deepEqual(received, [resumedMatch]);
  assert.deepEqual(errors, []);
  assert.equal(socket.listenerCount('match_found'), 0);
  assert.equal(socket.listenerCount('match_resumed'), 0);
  assert.equal(socket.calls.filter(([call, event]) => call === 'emit' && event === 'join_queue').length, 2);
});

test('serverと端末の時計がずれていてもserverNowとの差分だけでlocal startを決める', () => {
  assert.equal(localizeMatchStart({
    serverNow: 1_000_000,
    startsAt: 1_000_750,
  }, 50_000), 50_750);

  assert.equal(localizeMatchStart({
    serverNow: 5_000,
    startsAt: 5_750,
    startDelayMs: 900,
  }, 9_000_000), 9_000_900);
});

test('過去・不正なstart時刻はabsolute server時刻を使わず即時開始へ丸める', () => {
  assert.equal(localizeMatchStart({ serverNow: 2_000, startsAt: 1_000 }, 10_000), 10_000);
  assert.equal(localizeMatchStart({ startsAt: 99_999 }, 10_000), 10_000);
});
