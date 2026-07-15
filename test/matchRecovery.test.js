import assert from 'node:assert/strict';
import test from 'node:test';

import {
  normalizeResumeMatchAck,
  recoverRejectedResult,
  requestResumeMatchStatus,
} from '../src/network/matchRecovery.ts';

test('resume_match ackは既知statusだけを受け入れる', () => {
  assert.deepEqual(normalizeResumeMatchAck({
    ok: true,
    matchId: 'match-1',
    status: 'active',
  }), {
    ok: true,
    matchId: 'match-1',
    status: 'active',
    error: undefined,
  });
  assert.deepEqual(normalizeResumeMatchAck({ ok: true, status: 'unknown' }), {
    ok: true,
    matchId: undefined,
    status: undefined,
    error: undefined,
  });
  assert.deepEqual(normalizeResumeMatchAck(null), { ok: false, error: 'invalid_ack' });
});

test('resume_match status requestはack欠落をtimeoutとして確定する', async () => {
  const calls = [];
  const socket = {
    connected: true,
    emit: (...args) => calls.push(args),
  };

  const result = await requestResumeMatchStatus(socket, 'match-1', 2);

  assert.deepEqual(result, { ok: false, matchId: 'match-1', error: 'resume_match_timeout' });
  assert.equal(calls[0][0], 'resume_match');
  assert.deepEqual(calls[0][1], { matchId: 'match-1' });
});

test('active/resumedならforfeitし、match_finished eventを受けてからterminalとする', async () => {
  for (const status of ['active', 'resumed']) {
    let terminal = false;
    let leaveCount = 0;
    let beforeLeaveCount = 0;
    const outcome = await recoverRejectedResult({
      requestStatus: async () => ({ ok: true, status }),
      leaveActiveMatch: async () => {
        leaveCount++;
        terminal = true;
        return { ok: true };
      },
      isTerminal: () => terminal,
      onBeforeLeave: () => { beforeLeaveCount++; },
    });

    assert.deepEqual(outcome, { kind: 'server_terminal' });
    assert.equal(leaveCount, 1);
    assert.equal(beforeLeaveCount, 1);
  }
});

test('active forfeit後またはfinished/cancelled ack後にterminal eventがなければprotocol errorとする', async () => {
  for (const status of ['active', 'finished', 'cancelled']) {
    let leaveCount = 0;
    const outcome = await recoverRejectedResult({
      requestStatus: async () => ({ ok: true, status }),
      leaveActiveMatch: async () => {
        leaveCount++;
        return { ok: true };
      },
      isTerminal: () => false,
    });

    assert.deepEqual(outcome, { kind: 'missing_terminal_event', status });
    assert.equal(leaveCount, status === 'active' ? 1 : 0);
  }
});

test('status取得中にmatch_cancelledが届けばack errorよりserver terminalを優先する', async () => {
  let terminal = false;
  const outcome = await recoverRejectedResult({
    requestStatus: async () => {
      terminal = true;
      return { ok: false, error: 'match_not_found' };
    },
    leaveActiveMatch: async () => ({ ok: true }),
    isTerminal: () => terminal,
  });

  assert.deepEqual(outcome, { kind: 'server_terminal' });
});

test('status timeout/rate-limitでもbest-effort leaveでactive matchとtransportをcleanupする', async () => {
  let leaveCount = 0;
  const cleanupErrors = [];
  const outcome = await recoverRejectedResult({
    requestStatus: async () => ({ ok: false, error: 'rate_limited' }),
    leaveActiveMatch: async () => {
      leaveCount++;
      return { ok: false, error: 'leave_match_timeout' };
    },
    isTerminal: () => false,
    onBeforeFallbackCleanup: (error) => cleanupErrors.push(error),
  });

  assert.deepEqual(outcome, { kind: 'status_error', error: 'rate_limited' });
  assert.equal(leaveCount, 1);
  assert.deepEqual(cleanupErrors, ['rate_limited']);
});
