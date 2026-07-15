import assert from 'node:assert/strict';
import test from 'node:test';

import { createRuntimeId } from '../src/utils/runtimeId.ts';

test('uses randomUUID when available', () => {
  const expected = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const id = createRuntimeId({
    randomUUID: () => expected,
    getRandomValues: () => assert.fail('fallback should not run'),
  });
  assert.equal(id, expected);
});

test('HTTP-compatible getRandomValues fallback emits an RFC4122 v4 UUID', () => {
  const id = createRuntimeId({
    randomUUID: () => { throw new DOMException('insecure origin', 'SecurityError'); },
    getRandomValues: (bytes) => {
      bytes.fill(0xff);
      return bytes;
    },
  });
  assert.equal(id, 'ffffffff-ffff-4fff-bfff-ffffffffffff');
});

test('does not silently fall back to Math.random without Web Crypto', () => {
  assert.throws(() => createRuntimeId(null), /Web Crypto is required/);
});
