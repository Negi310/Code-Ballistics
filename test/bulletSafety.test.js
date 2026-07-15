import assert from 'node:assert/strict';
import test from 'node:test';

import {
  MAX_BULLET_DAMAGE,
  MAX_BULLET_SPEED,
  MAX_BULLETS_AFTER_SCRIPT_SPAWN,
  MAX_TOTAL_BULLETS,
  ROOT_SHOT_RESERVE,
  sanitizeDamage,
  sanitizeTurretDuration,
  sanitizeTurretInterval,
  sanitizeVariant,
  sanitizeVelocity,
  selectRootShotEvictionCandidate,
} from '../src/game/core/bulletSafety.ts';

test('non-finite bullet values are rejected and finite values are capped', () => {
  assert.equal(sanitizeVelocity(Number.NaN, 1), null);
  assert.equal(sanitizeVelocity(1, Number.POSITIVE_INFINITY), null);
  const velocity = sanitizeVelocity(30, 40);
  assert.ok(velocity);
  assert.ok(Math.abs(Math.hypot(velocity.vx, velocity.vy) - MAX_BULLET_SPEED) < 1e-10);

  assert.equal(sanitizeDamage(Number.NaN), null);
  assert.equal(sanitizeDamage(1000), MAX_BULLET_DAMAGE);
  assert.equal(sanitizeVariant(999), 255);
  assert.equal(sanitizeVariant(2.9), 2);
  assert.equal(sanitizeTurretInterval(0), 1);
  assert.equal(sanitizeTurretDuration(Number.POSITIVE_INFINITY), null);
  assert.equal(MAX_BULLETS_AFTER_SCRIPT_SPAWN + ROOT_SHOT_RESERVE, MAX_TOTAL_BULLETS);
});

test('root-shot eviction is deterministic and prefers old child bullets', () => {
  const bullets = [
    { canEmitChildren: true, frameCount: 999, randomSeed: 'root' },
    { canEmitChildren: false, frameCount: 1000, randomSeed: 'match:shot:9:child:0' },
    { canEmitChildren: false, frameCount: 1, randomSeed: 'match:shot:2:child:0' },
    { canEmitChildren: false, frameCount: 2000, randomSeed: 'match:shot:5:child:0' },
  ];
  assert.equal(selectRootShotEvictionCandidate(bullets), bullets[2]);
  assert.equal(selectRootShotEvictionCandidate([]), null);
});
