import assert from 'node:assert/strict';
import test from 'node:test';

import {
  describeServerEvent,
  isEventForMatch,
  normalizeMatchFinishedEvent,
} from '../src/network/matchResult.ts';

test('normalizes all terminal server match outcomes', () => {
  for (const result of ['win', 'loss', 'forfeit', 'disconnect', 'draw']) {
    assert.deepEqual(normalizeMatchFinishedEvent({
      matchId: 'match-1', result, ratingDelta: -8, rating: 992,
    }), {
      matchId: 'match-1', result, ratingDelta: -8, rating: 992,
    });
  }
});

test('rejects malformed results and ignores events for a stale match', () => {
  assert.equal(normalizeMatchFinishedEvent({
    matchId: 'match-1', result: 'victory', ratingDelta: 1, rating: 1001,
  }), null);
  assert.equal(isEventForMatch({ matchId: 'match-old' }, 'match-current'), false);
  assert.equal(isEventForMatch({ matchId: 'match-current' }, 'match-current'), true);
  assert.equal(describeServerEvent({ reason: 'persistence_error' }, 'fallback'), 'PERSISTENCE ERROR');
});
