import assert from 'node:assert/strict';
import test from 'node:test';

import { NetworkSystem } from '../src/game/systems/NetworkSystem.ts';

class FakeSocket {
  connected = true;
  listeners = new Map();
  emitted = [];
  fireAck = null;

  connect() {
    this.connected = true;
  }

  on(event, listener) {
    const listeners = this.listeners.get(event) ?? new Set();
    listeners.add(listener);
    this.listeners.set(event, listeners);
  }

  off(event, listener) {
    this.listeners.get(event)?.delete(listener);
  }

  emit(event, payload, ack) {
    this.emitted.push([event, payload]);
    if (payload?.type === 'player_fire') this.fireAck = ack;
  }

  dispatch(event, payload) {
    for (const listener of this.listeners.get(event) ?? []) listener(payload);
  }
}

const eventBus = { emit() {} };

test('renderer初期化前に届いた同室eventを順序どおりbufferし、別室eventを捨てる', async () => {
  const socket = new FakeSocket();
  const network = new NetworkSystem(eventBus, async () => socket);
  await network.connect('room-a');

  socket.dispatch('game_event', { room: 'room-a', type: 'player_state', tick: 1 });
  socket.dispatch('game_event', { room: 'room-b', type: 'player_fire', slot: 2 });
  socket.dispatch('game_event', { room: 'room-a', type: 'player_fire', slot: 1, shotSeed: 's' });

  assert.deepEqual(network.drainRemoteEvents(), [
    { room: 'room-a', type: 'player_state', tick: 1 },
    { room: 'room-a', type: 'player_fire', slot: 1, shotSeed: 's' },
  ]);
  assert.deepEqual(network.drainRemoteEvents(), []);

  network.dispose();
  socket.dispatch('game_event', { room: 'room-a', type: 'player_state', tick: 2 });
  assert.deepEqual(network.drainRemoteEvents(), []);
});

test('player_fireはauthoritative ackを検証してshot seedを返す', async () => {
  const socket = new FakeSocket();
  const network = new NetworkSystem(eventBus, async () => socket);
  await network.connect('room-a');

  const pending = network.emitPlayerFire('room-a', 2, 500, 1000);
  assert.deepEqual(socket.emitted.at(-1), [
    'game_event',
    { room: 'room-a', type: 'player_fire', slot: 2, x: 500 },
  ]);
  socket.fireAck({ ok: true, matchId: 'match-1', shotSequence: 7, shotSeed: 'seed:shot:7' });
  assert.deepEqual(await pending, {
    ok: true,
    matchId: 'match-1',
    shotSequence: 7,
    shotSeed: 'seed:shot:7',
  });
});

test('dispose中にsocket loadが完了してもlistenerを復活させない', async () => {
  const socket = new FakeSocket();
  let resolveSocket;
  const loading = new Promise((resolve) => { resolveSocket = resolve; });
  const network = new NetworkSystem(eventBus, () => loading);

  const connecting = network.connect('room-a');
  network.dispose();
  resolveSocket(socket);
  await connecting;

  assert.equal(socket.listeners.get('game_event')?.size ?? 0, 0);
});

test('player_fireのreject/timeoutでpendingを解放し、次のshotを送れる', async () => {
  const socket = new FakeSocket();
  const network = new NetworkSystem(eventBus, async () => socket);
  await network.connect('room-a');

  const rejected = network.emitPlayerFire('room-a', 0, 500, 1000);
  socket.fireAck({ ok: false, error: 'rate_limited' });
  assert.deepEqual(await rejected, { ok: false, error: 'rate_limited' });

  const timedOut = await network.emitPlayerFire('room-a', 1, 500, 5);
  assert.deepEqual(timedOut, { ok: false, error: 'player_fire_timeout' });

  const next = network.emitPlayerFire('room-a', 2, 500, 1000);
  socket.fireAck({ ok: true, shotSequence: 9, shotSeed: 'seed:shot:9' });
  assert.equal((await next).ok, true);
});

test('dispose resolves pending shot and ignores a late ack', async () => {
  const socket = new FakeSocket();
  const network = new NetworkSystem(eventBus, async () => socket);
  await network.connect('room-a');

  const pending = network.emitPlayerFire('room-a', 0, 500, 1000);
  const lateAck = socket.fireAck;
  network.dispose();

  assert.deepEqual(await pending, { ok: false, error: 'network_disposed' });
  lateAck({ ok: true, shotSequence: 10, shotSeed: 'seed:shot:10' });
  assert.deepEqual(network.drainRemoteEvents(), []);
});

test('disconnected transport does not buffer stale state or fire requests', async () => {
  const socket = new FakeSocket();
  const network = new NetworkSystem(eventBus, async () => socket);
  await network.connect('room-a');
  socket.connected = false;

  network.emitPlayerState('room-a', {
    x: 1, vx: 0, selectedSlot: 0, unlockedSlots: 1, charge: 0, tick: 1,
  });
  assert.deepEqual(await network.emitPlayerFire('room-a', 0, 1), {
    ok: false,
    error: 'not_connected',
  });
  assert.equal(socket.emitted.length, 0);
});
