import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeededRandom } from '../src/game/core/seededRandom.ts';

test('同じmatch seedは同じ乱数列を生成する', () => {
  const first = createSeededRandom('match-seed');
  const second = createSeededRandom('match-seed');
  assert.deepEqual(
    Array.from({ length: 20 }, () => first()),
    Array.from({ length: 20 }, () => second()),
  );
});

test('異なるmatch seedは異なる乱数列を生成する', () => {
  const first = createSeededRandom('seed-a');
  const second = createSeededRandom('seed-b');
  assert.notDeepEqual(
    Array.from({ length: 5 }, () => first()),
    Array.from({ length: 5 }, () => second()),
  );
});
