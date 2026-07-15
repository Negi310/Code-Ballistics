import assert from 'node:assert/strict';
import test from 'node:test';

import { characters } from '../src/data/characters.ts';
import { CodeEngine } from '../src/game/CodeEngine.ts';

test('all character default bullet presets remain valid DSL', () => {
  for (const character of characters) {
    for (const preset of character.defaultBullets) {
      const result = CodeEngine.parseAndCompile(preset.code);
      assert.equal(
        result.success,
        true,
        `${character.id}/${preset.name} should compile: ${result.error ?? 'unknown error'}`,
      );
      assert.equal(typeof result.compiledFn, 'function');
      assert.ok(result.tokenCount > 0);
    }
  }
});

test('keeps the documented numeric DSL syntax and allowlisted APIs', () => {
  const source = `
    const pi = Math.PI;
    var t = getTime();
    var direction = t > 10 && getEnemyX() >= getX() ? 1 : -1;
    var angle = atan2(getEnemyY() - getY(), getEnemyX() - getX());
    var speed = max(1, min(10, sqrt(25)));
    speed += random() * 0;
    if ((getVariant() === 0 || t !== 0) && !(t < 0)) {
      setDamage(abs(getDamage()));
      setVelocity(Math.cos(pi) * direction + cos(0) + cos(angle) * 0, -speed + sin(0) + tan(0));
    } else {
      emitBullet(0, -8, 1);
      deployTurret(18, 120, 0, -8, 1, 14);
    }
  `;

  const velocities = [];
  const result = CodeEngine.parseAndCompile(source);
  assert.equal(result.success, true, result.error);
  assert.ok(result.compiledFn);

  result.compiledFn({
    setVelocity: (vx, vy) => velocities.push([vx, vy]),
    emitBullet: () => assert.fail('unexpected branch'),
    deployTurret: () => assert.fail('unexpected branch'),
    getEnemyX: () => 20,
    getEnemyY: () => 10,
    getX: () => 5,
    getY: () => 5,
    getTime: () => 12,
    getDamage: () => 10,
    getVariant: () => 0,
    setDamage: () => {},
    sin: Math.sin,
    cos: Math.cos,
    abs: Math.abs,
    tan: Math.tan,
    atan2: Math.atan2,
    sqrt: Math.sqrt,
    min: Math.min,
    max: Math.max,
    random: () => 0.5,
  });

  assert.deepEqual(velocities, [[0, -5]]);
});

const rejectedPrograms = [
  ['fetch', 'fetch(1);'],
  ['window', 'var leaked = window;'],
  ['document', 'var leaked = document;'],
  ['globalThis', 'var leaked = globalThis;'],
  ['process', 'var leaked = process;'],
  ['computed Math member', 'var pi = Math["PI"];'],
  ['computed constructor escape', 'var value = ({})["constructor"];'],
  ['non-allowlisted Math member', 'var value = Math.constructor;'],
  ['function declaration', 'function attack() { return 1; }'],
  ['function expression', 'var attack = function () { return 1; };'],
  ['arrow function', 'const attack = () => 1;'],
  ['Function constructor', 'Function(1);'],
  ['while loop', 'while (true) {}'],
  ['do-while loop', 'do {} while (false);'],
  ['for loop', 'for (var i = 0; i < 1; i++) {}'],
  ['for-of loop', 'for (const value of [1]) {}'],
  ['for-in loop', 'for (const key in {}) {}'],
  ['class declaration', 'class Attack {}'],
  ['object literal', 'var value = {};'],
  ['array literal', 'var value = [1, 2, 3];'],
  ['new expression', 'var value = new Date();'],
  ['this access', 'var value = this;'],
  ['optional chaining', 'Math?.sin(0);'],
  ['API method extraction', 'var call = setVelocity;'],
  ['API property access', 'var call = setVelocity.call;'],
  ['string literal', 'var value = "not numeric DSL";'],
  ['template literal', 'var value = `not numeric DSL`;'],
  ['const reassignment', 'const value = 1; value = 2;'],
  ['let declaration', 'let value = 1;'],
];

for (const [name, source] of rejectedPrograms) {
  test(`rejects ${name}`, () => {
    const result = CodeEngine.parseAndCompile(source);
    assert.equal(result.success, false, `${name} unexpectedly compiled`);
    assert.match(result.error ?? '', /^(Syntax|Validation|Compilation) Error:/);
  });
}

test('computed member rejection is explicit', () => {
  const result = CodeEngine.parseAndCompile('var pi = Math["PI"];');
  assert.equal(result.success, false);
  assert.match(result.error ?? '', /Computed member access is not allowed/);
});

test('unknown direct calls cannot be disguised as local functions', () => {
  const result = CodeEngine.parseAndCompile('var fetch = 1; fetch(2);');
  assert.equal(result.success, false);
  assert.match(result.error ?? '', /Call to "fetch" is not allowed/);
});

test('Math.randomとrandom APIは同じ注入済み乱数源だけを使う', () => {
  const result = CodeEngine.parseAndCompile('setVelocity(random(), Math.random());');
  assert.equal(result.success, true, result.error);
  const values = [0.25, 0.75];
  let velocity;
  result.compiledFn({
    random: () => values.shift(),
    setVelocity: (vx, vy) => { velocity = [vx, vy]; },
  });
  assert.deepEqual(velocity, [0.25, 0.75]);
});

test('巨大なソースとASTを実行前に拒否する', () => {
  const oversized = CodeEngine.parseAndCompile(' '.repeat(5001));
  assert.equal(oversized.success, false);
  assert.match(oversized.error ?? '', /at most 5000 characters/);

  const complexSource = Array.from({ length: 200 }, (_, index) => `var v${index}=${index};`).join('');
  const overComplex = CodeEngine.parseAndCompile(complexSource);
  assert.equal(overComplex.success, false);
  assert.ok(overComplex.tokenCount > 512);
  assert.match(overComplex.error ?? '', /complexity limit/);
});
