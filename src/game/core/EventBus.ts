/**
 * EventBus - 型安全なイベント駆動通信ハブ。
 * System間の直接参照を排除し、疎結合を実現する。
 * シングルトンではなく、GameEngine インスタンスに紐付けて使用する。
 */

export type GameEventType =
  | 'BULLET_FIRED'        // 弾が発射された
  | 'ENTITY_HIT'          // 弾が何かに命中した
  | 'ENTITY_DESTROYED'    // エンティティが破壊された
  | 'RESOURCE_COLLECTED'  // リソースが回収された
  | 'SLOT_UNLOCKED'       // スロットがアンロックされた
  | 'GAME_OVER'           // ゲーム終了
  | 'NOTIFICATION';       // UI通知

export interface GameEventPayloads {
  BULLET_FIRED: { bulletId: string; isPlayerOwned: boolean };
  ENTITY_HIT: { bulletId: string; targetId: string; damage: number; x: number; y: number; color: number; isPlayerImpact: boolean };
  ENTITY_DESTROYED: { entityId: string; x: number; y: number; color: number; isPlayer: boolean };
  RESOURCE_COLLECTED: { entityId: string; isPlayerTarget: boolean };
  SLOT_UNLOCKED: { slot: number; isPlayer: boolean };
  GAME_OVER: { winner: 'player' | 'enemy' };
  NOTIFICATION: { message: string; color: number };
}

type Listener<T extends GameEventType> = (payload: GameEventPayloads[T]) => void;

export class EventBus {
  private listeners: Partial<{
    [K in GameEventType]: Set<Listener<K>>;
  }> = {};

  public on<T extends GameEventType>(event: T, callback: Listener<T>): void {
    if (!this.listeners[event]) {
      (this.listeners[event] as unknown as Set<Listener<T>>) = new Set();
    }
    (this.listeners[event] as unknown as Set<Listener<T>>).add(callback);
  }

  public off<T extends GameEventType>(event: T, callback: Listener<T>): void {
    (this.listeners[event] as Set<Listener<T>> | undefined)?.delete(callback);
  }

  public emit<T extends GameEventType>(event: T, payload: GameEventPayloads[T]): void {
    (this.listeners[event] as Set<Listener<T>> | undefined)?.forEach(cb => cb(payload));
  }

  public clear(): void {
    this.listeners = {};
  }
}
