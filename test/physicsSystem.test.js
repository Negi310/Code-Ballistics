import assert from 'node:assert/strict';
import test from 'node:test';

import { EventBus } from '../src/game/core/EventBus.ts';
import { GameState } from '../src/game/core/GameState.ts';
import { createBulletState } from '../src/game/entities/BulletState.ts';
import { createResourceBoxState } from '../src/game/entities/ResourceBoxState.ts';
import { createShipState } from '../src/game/entities/ShipState.ts';
import { PhysicsSystem } from '../src/game/systems/PhysicsSystem.ts';

function createState() {
  const state = new GameState(800, 600);
  state.playerShip = createShipState(100, 500, true, 0x22d3ee);
  state.enemyShip = createShipState(400, 100, false, 0xff5a6b);
  return state;
}

function createStationaryBullet(id, target, isPlayerOwned, damage) {
  const bullet = createBulletState(target.x, target.y, isPlayerOwned, target.id, null);
  bullet.id = id;
  bullet.vx = 0;
  bullet.vy = 0;
  bullet.damage = damage;
  return bullet;
}

test('ship HPは同一frameの複数hitを順番に累積し、KO eventは0への遷移時だけ発火する', () => {
  const state = createState();
  const eventBus = new EventBus();
  const physics = new PhysicsSystem(eventBus);
  const hitDamages = [];
  const destroyedIds = [];
  eventBus.on('ENTITY_HIT', ({ damage }) => hitDamages.push(damage));
  eventBus.on('ENTITY_DESTROYED', ({ entityId }) => destroyedIds.push(entityId));
  state.bullets = [
    createStationaryBullet('shot-1', state.enemyShip, true, 30),
    createStationaryBullet('shot-2', state.enemyShip, true, 25),
  ];

  physics.fixedUpdate(state);

  assert.equal(state.enemyShip.hp, 45);
  assert.deepEqual(hitDamages, [30, 25]);
  assert.deepEqual(destroyedIds, []);

  state.bullets = [
    createStationaryBullet('shot-3', state.enemyShip, true, 30),
    createStationaryBullet('shot-4', state.enemyShip, true, 30),
    createStationaryBullet('shot-after-ko', state.enemyShip, true, 5),
  ];
  physics.fixedUpdate(state);

  assert.equal(state.enemyShip.hp, 0);
  assert.deepEqual(destroyedIds, [state.enemyShip.id]);
});

test('ship damageは共通safetyと同じく有限値を1..100へ丸め、非有限弾を破棄する', () => {
  const state = createState();
  const eventBus = new EventBus();
  const physics = new PhysicsSystem(eventBus);
  const hitDamages = [];
  eventBus.on('ENTITY_HIT', ({ damage }) => hitDamages.push(damage));

  state.bullets = [createStationaryBullet('zero', state.enemyShip, true, 0)];
  physics.fixedUpdate(state);
  assert.equal(state.enemyShip.hp, 99);

  state.bullets = [createStationaryBullet('capped', state.enemyShip, true, 1_000)];
  physics.fixedUpdate(state);
  assert.equal(state.enemyShip.hp, 0);
  assert.deepEqual(hitDamages, [1, 100]);

  state.enemyShip.hp = 100;
  const invalid = createStationaryBullet('invalid', state.enemyShip, true, Number.NaN);
  state.bullets = [invalid];
  const destroyed = physics.fixedUpdate(state);
  assert.equal(state.enemyShip.hp, 100);
  assert.deepEqual(destroyed.bullets, [invalid]);
  assert.deepEqual(hitDamages, [1, 100]);
});

test('同じResourceBoxへの同一frame複数hitは最初のlethal hitだけで破壊する', () => {
  const state = createState();
  const box = createResourceBoxState(300, 300, 0, 50, 1, 'BOX');
  state.resourceBoxes = [box];
  state.bullets = [
    createStationaryBullet('first', box, true, 50),
    createStationaryBullet('second', box, false, 50),
  ];
  const eventBus = new EventBus();
  const physics = new PhysicsSystem(eventBus);
  const destroyedIds = [];
  eventBus.on('ENTITY_DESTROYED', ({ entityId }) => destroyedIds.push(entityId));

  const destroyed = physics.fixedUpdate(state);

  assert.deepEqual(destroyed.boxes, [box]);
  assert.equal(box.lastHitByPlayer, true);
  assert.deepEqual(destroyedIds, [box.id]);
});

test('画面外へ出たResourceBoxは同一frameの後続hitでdrop所有者を上書きされない', () => {
  const state = createState();
  const box = createResourceBoxState(-40, 300, -10, 50, 1, 'BOX');
  state.resourceBoxes = [box];
  state.bullets = [
    createStationaryBullet('first', { ...box, x: -50 }, true, 50),
    createStationaryBullet('second', { ...box, x: -50 }, false, 50),
  ];
  const eventBus = new EventBus();
  const physics = new PhysicsSystem(eventBus);
  const destroyedIds = [];
  eventBus.on('ENTITY_DESTROYED', ({ entityId }) => destroyedIds.push(entityId));

  const destroyed = physics.fixedUpdate(state);

  assert.deepEqual(destroyed.boxes, [box]);
  assert.equal(box.lastHitByPlayer, undefined);
  assert.deepEqual(destroyedIds, []);
});

test('bulletは左右の大幅越境もworld幅でwrapし、境界を跨ぐtrailを現在位置へresetする', () => {
  const state = createState();
  const target = { id: 'none', x: 0, y: 0 };
  const cases = [
    { id: 'right', x: 799, y: 200, vx: 5, expectedX: 4 },
    { id: 'left', x: 1, y: 250, vx: -5, expectedX: 796 },
    { id: 'far-right', x: 100, y: 300, vx: 2_505, expectedX: 205 },
    { id: 'far-left', x: 100, y: 350, vx: -2_505, expectedX: 795 },
  ];
  state.bullets = cases.map(({ id, x, y, vx }) => {
    const bullet = createStationaryBullet(id, { ...target, x, y }, true, 10);
    bullet.vx = vx;
    bullet.trailPoints = [{ x: x - Math.sign(vx), y }, { x, y }];
    return bullet;
  });
  const physics = new PhysicsSystem(new EventBus());

  physics.fixedUpdate(state);

  for (let index = 0; index < cases.length; index++) {
    const bullet = state.bullets[index];
    assert.equal(bullet.x, cases[index].expectedX);
    assert.deepEqual(bullet.trailPoints, [{ x: cases[index].expectedX, y: cases[index].y }]);
  }
});

test('左右境界を挟むbulletとshipはtoroidal距離とmirrored grid検索で衝突する', () => {
  const state = createState();
  state.playerShip.x = 2;
  state.enemyShip.x = 798;
  const playerShot = createStationaryBullet('player-boundary-shot', state.enemyShip, true, 10);
  playerShot.x = 2;
  const enemyShot = createStationaryBullet('enemy-boundary-shot', state.playerShip, false, 10);
  enemyShot.x = 798;
  state.bullets = [playerShot, enemyShot];
  const eventBus = new EventBus();
  const hitTargets = [];
  eventBus.on('ENTITY_HIT', ({ targetId }) => hitTargets.push(targetId));
  const physics = new PhysicsSystem(eventBus);

  const destroyed = physics.fixedUpdate(state);

  assert.equal(state.enemyShip.hp, 90);
  assert.equal(state.playerShip.hp, 90);
  assert.deepEqual(hitTargets, [state.enemyShip.id, state.playerShip.id]);
  assert.deepEqual(destroyed.bullets, [playerShot, enemyShot]);
});

test('左右wrapしないResourceBoxは反対側境界のbulletから不可視hitされない', () => {
  const state = createState();
  const box = createResourceBoxState(798, 300, 0, 50, 1, 'BOX');
  const shot = createStationaryBullet('opposite-edge-shot', box, true, 50);
  shot.x = 2;
  state.resourceBoxes = [box];
  state.bullets = [shot];
  const eventBus = new EventBus();
  const hitTargets = [];
  eventBus.on('ENTITY_HIT', ({ targetId }) => hitTargets.push(targetId));
  const physics = new PhysicsSystem(eventBus);

  const destroyed = physics.fixedUpdate(state);

  assert.equal(box.hp, 50);
  assert.deepEqual(box.lastHitByPlayer, undefined);
  assert.deepEqual(hitTargets, []);
  assert.deepEqual(destroyed.boxes, []);
  assert.deepEqual(destroyed.bullets, []);
});
