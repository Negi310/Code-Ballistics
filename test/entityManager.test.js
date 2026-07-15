import assert from 'node:assert/strict';
import test from 'node:test';

import { EntityManager } from '../src/game/core/EntityManager.ts';
import { GameState } from '../src/game/core/GameState.ts';
import { MAX_TOTAL_BULLETS } from '../src/game/core/bulletSafety.ts';

test('authoritative root shot can reserve a slot at the total bullet cap', () => {
  const state = new GameState(1040, 1000);
  const entities = new EntityManager();
  for (let index = 0; index < MAX_TOTAL_BULLETS; index++) {
    assert.ok(entities.spawnBullet(
      state, 0, 0, true, null, null, 0, index === 0, null, null, `seed-${index}`,
    ));
  }

  assert.equal(entities.spawnBullet(state, 0, 0, true, null, null), null);
  const evicted = entities.reserveRootBulletSlot(state);
  assert.equal(evicted.length, 1);
  assert.equal(state.bullets.length, MAX_TOTAL_BULLETS - 1);
  assert.ok(entities.spawnBullet(state, 0, 0, true, null, null, 0, true, null, null, 'new-root'));
  assert.equal(state.bullets.length, MAX_TOTAL_BULLETS);
});
