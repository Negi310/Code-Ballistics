export interface GameStateSnapshot {
  playerHp: number;
  enemyHp: number;
  playerCharge: number;
  playerCost: number;
  playerSlotCosts: number[];
  selectedSlot: number;
  unlockedSlots: number;
  enemyCharge: number;
  enemyCost: number;
  enemySlotCosts: number[];
  enemySelectedSlot: number;
  enemyUnlockedSlots: number;
  compression: number;
}

export type GameWinner = 'player' | 'enemy';

export function publishGameFrame(
  snapshot: GameStateSnapshot,
  winner: GameWinner | null,
  onStateUpdate?: (snapshot: GameStateSnapshot) => void,
  onGameOver?: (winner: GameWinner, snapshot: GameStateSnapshot) => void,
): void {
  // The KO snapshot must become observable before the result callback reports it.
  onStateUpdate?.(snapshot);
  if (winner) onGameOver?.(winner, snapshot);
}
