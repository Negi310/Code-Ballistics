import assert from 'node:assert/strict';
import test from 'node:test';

import { createMatchExitSession, leaveMatchAndDisconnect } from '../src/network/matchExit.ts';

class FakeSocket {
  connected = true;
  calls = [];
  ack = null;

  emit(event, payload, ack) {
    this.calls.push(['emit', event, payload]);
    this.ack = ack;
  }

  disconnect() {
    this.calls.push(['disconnect']);
    this.connected = false;
  }
}

test('leave_matchはserver ackを受け取るまでdisconnectしない', async () => {
  const socket = new FakeSocket();
  const leaving = leaveMatchAndDisconnect(socket, 'match-1', 1000);

  assert.deepEqual(socket.calls, [['emit', 'leave_match', { matchId: 'match-1' }]]);
  assert.equal(socket.connected, true);

  socket.ack({ ok: true, matchId: 'match-1' });
  assert.deepEqual(await leaving, { ok: true, matchId: 'match-1', error: undefined });
  assert.deepEqual(socket.calls.at(-1), ['disconnect']);
});

test('leave_match ackが返らない場合もtimeout後にdisconnectする', async () => {
  const socket = new FakeSocket();
  const result = await leaveMatchAndDisconnect(socket, 'match-2', 5);

  assert.deepEqual(result, { ok: false, matchId: 'match-2', error: 'leave_match_timeout' });
  assert.equal(socket.connected, false);
  assert.equal(socket.calls.filter(([event]) => event === 'disconnect').length, 1);
});

test('StrictMode相当のsetup-cleanup-setupではforfeitせず、明示leaveの二重呼び出しだけを1回にまとめる', async () => {
  const socket = new FakeSocket();
  const firstSetup = createMatchExitSession(socket, 'match-strict', 1000);

  firstSetup.disconnectTransport();
  assert.equal(socket.calls.some(([, event]) => event === 'leave_match'), false);

  // React StrictMode の再 setup で transport が再接続された状態を再現する。
  socket.connected = true;
  const secondSetup = createMatchExitSession(socket, 'match-strict', 1000);
  const firstLeave = secondSetup.leave();
  const duplicateLeave = secondSetup.leave();

  assert.equal(firstLeave, duplicateLeave);
  assert.equal(socket.calls.filter(([, event]) => event === 'leave_match').length, 1);
  socket.ack({ ok: true, matchId: 'match-strict' });
  assert.equal((await firstLeave).ok, true);
});
