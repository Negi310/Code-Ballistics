import type { BattleOutcome } from './matchResult';

export type OnlineBattlePhase = 'active' | 'awaiting_server' | 'terminal';
export type OnlineBattleEvent = 'local_game_over' | 'result_rejected' | 'server_terminal';
export type BattleMode = 'offline' | 'online' | undefined;

export function transitionOnlineBattlePhase(
  phase: OnlineBattlePhase,
  event: OnlineBattleEvent,
): OnlineBattlePhase {
  if (event === 'server_terminal') return 'terminal';
  if (event === 'result_rejected' && phase !== 'terminal') return 'awaiting_server';
  if (phase === 'active' && event === 'local_game_over') return 'awaiting_server';
  return phase;
}

/** Online pause prompts must not stop simulation while remote events keep arriving. */
export function shouldRunBattleSimulation(
  mode: BattleMode,
  outcome: BattleOutcome | null,
  isMenuPromptOpen: boolean,
): boolean {
  if (outcome) return false;
  return mode === 'online' || !isMenuPromptOpen;
}

/** A locally predicted KO is not final until the server emits a terminal event. */
export function canUseBattleExitActions(
  mode: BattleMode,
  phase: OnlineBattlePhase,
): boolean {
  return mode !== 'online' || phase !== 'awaiting_server';
}

export function shouldForfeitOnExit(
  mode: BattleMode,
  matchId: string | undefined,
  phase: OnlineBattlePhase,
): boolean {
  return mode === 'online' && Boolean(matchId) && phase === 'active';
}
