import assert from 'node:assert/strict';
import test from 'node:test';

import {
  canUseBattleExitActions,
  shouldForfeitOnExit,
  shouldRunBattleSimulation,
  transitionOnlineBattlePhase,
} from '../src/network/battleFlow.ts';

test('online ESC prompt keeps simulation running while offline prompt pauses it', () => {
  assert.equal(shouldRunBattleSimulation('online', null, true), true);
  assert.equal(shouldRunBattleSimulation('offline', null, true), false);
  assert.equal(shouldRunBattleSimulation('online', 'win', true), false);
});

test('local online KO waits for an authoritative server terminal event', () => {
  let phase = transitionOnlineBattlePhase('active', 'local_game_over');
  assert.equal(phase, 'awaiting_server');
  assert.equal(transitionOnlineBattlePhase(phase, 'local_game_over'), 'awaiting_server');

  phase = transitionOnlineBattlePhase(phase, 'server_terminal');
  assert.equal(phase, 'terminal');
  assert.equal(transitionOnlineBattlePhase(phase, 'local_game_over'), 'terminal');
});

test('Retry, Return and forfeit are locked only during server judgement', () => {
  assert.equal(canUseBattleExitActions('online', 'active'), true);
  assert.equal(shouldForfeitOnExit('online', 'match-1', 'active'), true);

  assert.equal(canUseBattleExitActions('online', 'awaiting_server'), false);
  assert.equal(shouldForfeitOnExit('online', 'match-1', 'awaiting_server'), false);

  assert.equal(canUseBattleExitActions('online', 'terminal'), true);
  assert.equal(shouldForfeitOnExit('online', 'match-1', 'terminal'), false);
  assert.equal(canUseBattleExitActions('offline', 'active'), true);
});

test('result rejection keeps judgement and exits locked until server reconciliation finishes', () => {
  const awaiting = transitionOnlineBattlePhase('active', 'local_game_over');
  assert.equal(awaiting, 'awaiting_server');
  assert.equal(canUseBattleExitActions('online', awaiting), false);

  const rejected = transitionOnlineBattlePhase(awaiting, 'result_rejected');
  assert.equal(rejected, 'awaiting_server');
  assert.equal(canUseBattleExitActions('online', rejected), false);
  assert.equal(shouldForfeitOnExit('online', 'match-1', rejected), false);

  const terminal = transitionOnlineBattlePhase(rejected, 'server_terminal');
  assert.equal(terminal, 'terminal');
  assert.equal(canUseBattleExitActions('online', terminal), true);
});
