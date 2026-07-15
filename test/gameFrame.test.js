import assert from 'node:assert/strict';
import test from 'node:test';

import { publishGameFrame } from '../src/game/core/gameFrame.ts';

function snapshot(overrides = {}) {
  return {
    playerHp: 100,
    enemyHp: 100,
    playerCharge: 0,
    playerCost: 1,
    playerSlotCosts: [1, 1, 1],
    selectedSlot: 0,
    unlockedSlots: 1,
    enemyCharge: 0,
    enemyCost: 1,
    enemySlotCosts: [1, 1, 1],
    enemySelectedSlot: 0,
    enemyUnlockedSlots: 1,
    compression: 0,
    ...overrides,
  };
}

test('KO frameは同じHP snapshotをstate更新後にgame overへ渡す', () => {
  const koSnapshot = snapshot({ enemyHp: 0 });
  const calls = [];

  publishGameFrame(
    koSnapshot,
    'player',
    (state) => calls.push(['state', state]),
    (winner, state) => calls.push(['game_over', winner, state]),
  );

  assert.deepEqual(calls, [
    ['state', koSnapshot],
    ['game_over', 'player', koSnapshot],
  ]);
  assert.equal(calls[1][2].enemyHp, 0);
});

test('通常frameではgame over callbackを呼ばない', () => {
  let gameOverCalled = false;
  publishGameFrame(snapshot(), null, () => {}, () => { gameOverCalled = true; });
  assert.equal(gameOverCalled, false);
});
