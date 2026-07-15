import type { ShipState } from '../entities/ShipState.ts';
import type { BulletState } from '../entities/BulletState.ts';
import type { ParticleState } from '../entities/ParticleState.ts';
import type { ResourceBoxState } from '../entities/ResourceBoxState.ts';
import type { ResourceState } from '../entities/ResourceState.ts';
import type { BaseEntity } from '../entities/BaseEntity.ts';

/**
 * GameState - ゲーム全体の純粋なデータコンテナ。
 * ロジックや描画への参照を持たず、すべてのゲームデータを一元管理する。
 * Fixed Timestep ループにおける "previous" と "current" 状態の差分補間（Lerp）にも使用する。
 */
export class GameState {
  // ゲームエリアサイズ
  public readonly worldWidth: number;
  public readonly worldHeight: number;

  // エンティティ
  public playerShip!: ShipState;
  public enemyShip!: ShipState;
  public bullets: BulletState[] = [];
  public particles: ParticleState[] = [];
  public resourceBoxes: ResourceBoxState[] = [];
  public resources: ResourceState[] = [];

  // ゲーム進行
  /** スペース圧縮率 (0 〜 0.4) */
  public compressionFactor: number = 0;
  /** 積算フレーム数 (固定タイムステップ単位) */
  public tick: number = 0;
  /** ゲームが進行中かどうか */
  public isRunning: boolean = false;
  /** プレビューモード（HP ゼロで終了しない） */
  public isPreview: boolean = false;

  // スロット情報（プレイヤー側）
  public playerCodes: string[] = ['', '', ''];
  public playerCosts: number[] = [0, 0, 0];
  public compiledPlayerFns: BulletState['compiledFn'][] = [null, null, null];

  // 敵スロット
  public enemyUnlockedSlots: number = 1;
  public opponentCode: string = '';
  public enemyCodes: string[] = ['', '', ''];
  public enemyCosts: number[] = [0, 0, 0];
  public compiledEnemyFns: BulletState['compiledFn'][] = [null, null, null];

  // ネットワーク
  public room: string | undefined;

  constructor(worldWidth: number, worldHeight: number) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
  }

  /** アクティブな全エンティティを返すユーティリティ */
  public getActiveEntities(): BaseEntity[] {
    return [
      this.playerShip,
      this.enemyShip,
      ...this.bullets.filter(b => b.active),
      ...this.resourceBoxes.filter(r => r.active),
      ...this.resources.filter(r => r.active),
      ...this.particles.filter(p => p.active),
    ];
  }

  /** IDからエンティティを高速検索するためのマップを構築（毎フレーム呼ばない想定） */
  public buildEntityMap(): Map<string, BaseEntity> {
    const map = new Map<string, BaseEntity>();
    for (const e of this.getActiveEntities()) {
      map.set(e.id, e);
    }
    return map;
  }
}
