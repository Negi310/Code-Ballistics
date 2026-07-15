import assert from 'node:assert/strict';
import test from 'node:test';

import { CodeEngine } from '../src/game/CodeEngine.ts';
import { createCanonicalMirrorContext } from '../src/game/core/canonicalMirror.ts';

function makeContext(overrides = {}) {
  return {
    x: 800,
    y: 100,
    vx: 2,
    vy: 3,
    t: 0,
    frameCount: 0,
    damage: 10,
    targetX: 240,
    targetY: 900,
    setVelocity() {},
    emitBullet() {},
    deployTurret() {},
    getEnemyX: () => 240,
    getEnemyY: () => 900,
    getX: () => 800,
    getY: () => 100,
    getTime: () => 0,
    getDamage: () => 10,
    getVariant: () => 0,
    setDamage() {},
    sin: Math.sin,
    cos: Math.cos,
    abs: Math.abs,
    tan: Math.tan,
    atan2: Math.atan2,
    sqrt: Math.sqrt,
    min: Math.min,
    max: Math.max,
    random: () => 0.5,
    ...overrides,
  };
}

test('remote DSL sees canonical coordinates and both velocity axes are mirrored', () => {
  let localVelocity;
  const localContext = makeContext({
    setVelocity: (vx, vy) => { localVelocity = [vx, vy]; },
  });
  const canonical = createCanonicalMirrorContext(localContext, 1040, 1000);
  const compiled = CodeEngine.parseAndCompile(`
    var dx = getEnemyX() - getX();
    var dy = getEnemyY() - getY();
    setVelocity(dx, dy);
  `);

  assert.equal(compiled.success, true, compiled.error);
  compiled.compiledFn(canonical);

  assert.deepEqual(
    [canonical.x, canonical.y, canonical.vx, canonical.vy],
    [240, 900, -2, -3],
  );
  assert.deepEqual(localVelocity, [-560, 800]);
});

test('remote child and turret shot vectors use the same canonical mirror', () => {
  const emitted = [];
  const turrets = [];
  const canonical = createCanonicalMirrorContext(makeContext({
    emitBullet: (...args) => emitted.push(args),
    deployTurret: (...args) => turrets.push(args),
  }), 1040, 1000);

  canonical.emitBullet(4, -8, 2, 12);
  canonical.deployTurret(18, 120, -3, -9, 1, 14);

  assert.deepEqual(emitted, [[-4, 8, 2, 12]]);
  assert.deepEqual(turrets, [[18, 120, 3, 9, 1, 14]]);
});
