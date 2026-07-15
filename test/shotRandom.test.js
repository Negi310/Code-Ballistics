import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createAuthoritativeShotSeed,
  createBulletRandom,
  createChildBulletSeed,
  createResourceRandom,
} from '../src/game/core/shotRandom.ts';

test('each shot and child receives a stable independent random stream', () => {
  const shotSeed = createAuthoritativeShotSeed('match-seed', 7);
  const childASeed = createChildBulletSeed(shotSeed, 0);
  const childBSeed = createChildBulletSeed(shotSeed, 1);
  const childA = createBulletRandom(childASeed);
  const childACopy = createBulletRandom(childASeed);
  const childB = createBulletRandom(childBSeed);

  const firstA = childA();
  childA();
  assert.equal(childACopy(), firstA, 'another bullet closure must not inherit A progress');
  assert.notEqual(childB(), firstA, 'different child paths must use different streams');
});

test('resource RNG does not advance when remote shot RNG is consumed', () => {
  const expectedResources = createResourceRandom('match-seed');
  const actualResources = createResourceRandom('match-seed');
  const remoteShot = createBulletRandom(createAuthoritativeShotSeed('match-seed', 3));

  remoteShot();
  remoteShot();
  remoteShot();

  assert.deepEqual(
    [actualResources(), actualResources(), actualResources()],
    [expectedResources(), expectedResources(), expectedResources()],
  );
});
