import type { BulletState, BulletTurretConfig } from '../entities/BulletState.ts';
import type { ParticleState } from '../entities/ParticleState.ts';
import {
  createBulletState, resetBulletState,
} from '../entities/BulletState.ts';
import {
  createParticleState, resetParticleState,
} from '../entities/ParticleState.ts';
import type { GameState } from './GameState.ts';
import {
  MAX_TOTAL_BULLETS,
  selectRootShotEvictionCandidate,
} from './bulletSafety.ts';
import { createRuntimeId } from '../../utils/runtimeId.ts';

export class EntityManager {
  private bulletPool: BulletState[] = [];
  private particlePool: ParticleState[] = [];

  /** Bulletをプールまたはnewで取得し、GameStateのbullets配列に追加 */
  public spawnBullet(
    state: GameState,
    x: number, y: number,
    isPlayerOwned: boolean,
    targetId: string | null,
    compiledFn: BulletState['compiledFn'],
    variant: number = 0,
    canEmitChildren: boolean = true,
    lifeFrames: number | null = null,
    turretConfig: BulletTurretConfig | null = null,
    randomSeed: string = createRuntimeId(),
  ): BulletState | null {
    if (state.bullets.length >= MAX_TOTAL_BULLETS) return null;
    const bullet = this.bulletPool.pop();
    if (bullet) {
      resetBulletState(
        bullet,
        x,
        y,
        isPlayerOwned,
        targetId,
        compiledFn,
        variant,
        canEmitChildren,
        lifeFrames,
        turretConfig,
        randomSeed,
      );
      state.bullets.push(bullet);
      return bullet;
    }
    return this.addToState(
      state.bullets,
      createBulletState(
        x,
        y,
        isPlayerOwned,
        targetId,
        compiledFn,
        variant,
        canEmitChildren,
        lifeFrames,
        turretConfig,
        randomSeed,
      ),
    );
  }

  /** BulletをGameStateから削除してPoolに返却 */
  public destroyBullet(state: GameState, bullet: BulletState): void {
    bullet.active = false;
    const idx = state.bullets.indexOf(bullet);
    if (idx !== -1) state.bullets.splice(idx, 1);
    this.bulletPool.push(bullet);
  }

  /** Makes an authoritative root shot fit even when script children filled the cap. */
  public reserveRootBulletSlot(state: GameState): BulletState[] {
    const evicted: BulletState[] = [];
    while (state.bullets.length >= MAX_TOTAL_BULLETS) {
      const candidate = selectRootShotEvictionCandidate(state.bullets);
      if (!candidate) break;
      this.destroyBullet(state, candidate);
      evicted.push(candidate);
    }
    return evicted;
  }

  /** Particleをプールまたはnewで取得し、GameStateのparticles配列に追加 */
  public spawnParticle(
    state: GameState,
    x: number, y: number,
    color: number,
    vx: number, vy: number,
    size: number, life: number
  ): ParticleState {
    const p = this.particlePool.pop();
    if (p) {
      resetParticleState(p, x, y, color, vx, vy, size, life);
      state.particles.push(p);
      return p;
    }
    return this.addToState(state.particles, createParticleState(x, y, color, vx, vy, size, life));
  }

  /** ParticleをGameStateから削除してPoolに返却 */
  public destroyParticle(state: GameState, p: ParticleState): void {
    p.active = false;
    const idx = state.particles.indexOf(p);
    if (idx !== -1) state.particles.splice(idx, 1);
    this.particlePool.push(p);
  }

  /** 爆発エフェクトを一括生成する便利メソッド */
  public spawnExplosion(
    state: GameState,
    x: number, y: number,
    color: number,
    count: number = 10
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 1;
      const life = Math.random() * 20 + 20;
      this.spawnParticle(state, x, y, color,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        Math.random() * 6 + 2, life);
    }
  }

  private addToState<T>(arr: T[], item: T): T {
    arr.push(item);
    return item;
  }
}
