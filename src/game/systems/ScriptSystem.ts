import type { GameState } from '../core/GameState';
import type { BulletState, BulletScriptContext, BulletTurretConfig } from '../entities/BulletState';

type PendingBullet = {
  vx: number;
  vy: number;
  variant: number;
  damage: number;
  lifeFrames?: number | null;
  turretConfig?: BulletTurretConfig | null;
};

export class ScriptSystem {
  private static readonly BULLET_SPEED_MULTIPLIER = 0.75 * 1;
  private static readonly MAX_BULLET_SPEED = 180;

  public fixedUpdate(state: GameState): void {
    for (const bullet of state.bullets) {
      if (bullet.turretConfig && this.shouldFireTurretShot(bullet)) {
        const turret = bullet.turretConfig;
        this.spawnChildBullets(state, bullet, [{
          vx: turret.shotVx,
          vy: turret.shotVy,
          variant: turret.variant,
          damage: turret.damage,
        }]);
      }

      if (!bullet.compiledFn) {
        continue;
      }

      const target = bullet.isPlayerOwned ? state.enemyShip : state.playerShip;
      const pendingBullets: PendingBullet[] = [];

      const context: BulletScriptContext = {
        x: bullet.x,
        y: bullet.y,
        vx: bullet.vx,
        vy: bullet.vy,
        t: bullet.frameCount * 0.01,
        frameCount: bullet.frameCount,
        damage: bullet.damage,
        targetX: target?.x ?? 0,
        targetY: target?.y ?? 0,
        setVelocity: (vx: number, vy: number) => {
          context.vx = vx;
          context.vy = vy;
        },
        emitBullet: (vx: number, vy: number, variant: number = 0, damage?: number) => {
          if (!bullet.canEmitChildren || bullet.frameCount !== 0) return;
          pendingBullets.push({
            vx,
            vy,
            variant,
            damage: damage ?? bullet.damage,
          });
        },
        deployTurret: (
          interval: number,
          duration: number,
          shotVx: number,
          shotVy: number,
          variant: number = 0,
          damage?: number,
        ) => {
          if (!bullet.canEmitChildren || bullet.frameCount !== 0) return;
          pendingBullets.push({
            vx: 0,
            vy: 0,
            variant,
            damage: damage ?? bullet.damage,
            lifeFrames: Math.max(1, Math.floor(duration)),
            turretConfig: {
              interval: Math.max(1, Math.floor(interval)),
              shotVx,
              shotVy,
              variant,
              damage: Math.max(1, Math.min(100, damage ?? bullet.damage)),
            },
          });
        },
        getEnemyX: () => target?.x ?? 0,
        getEnemyY: () => target?.y ?? 0,
        getX: () => bullet.x,
        getY: () => bullet.y,
        getTime: () => bullet.frameCount,
        getDamage: () => bullet.damage,
        getVariant: () => bullet.variant,
        setDamage: (d: number) => { bullet.damage = Math.max(1, Math.min(100, d)); },
        sin: Math.sin, cos: Math.cos, abs: Math.abs,
        tan: Math.tan, atan2: Math.atan2, sqrt: Math.sqrt,
        min: Math.min, max: Math.max, random: Math.random,
      };

      try {
        bullet.compiledFn.call(context, context);
        this.applyVelocity(bullet, context.vx, context.vy);
      } catch (e) {
        console.warn('[ScriptSystem] Script error, disabling:', e);
        bullet.compiledFn = null;
      }

      if (pendingBullets.length > 0) {
        this.spawnChildBullets(state, bullet, pendingBullets);
      }

      bullet.frameCount++;
    }
  }

  private shouldFireTurretShot(bullet: BulletState): boolean {
    if (!bullet.turretConfig) return false;
    return bullet.frameCount > 0 && bullet.frameCount % bullet.turretConfig.interval === 0;
  }

  private applyVelocity(bullet: BulletState, vx: number, vy: number): void {
    const scaledVx = vx * ScriptSystem.BULLET_SPEED_MULTIPLIER;
    const scaledVy = vy * ScriptSystem.BULLET_SPEED_MULTIPLIER;
    const speed = Math.sqrt(scaledVx * scaledVx + scaledVy * scaledVy);
    const maxSpeed = ScriptSystem.MAX_BULLET_SPEED;
    if (speed > maxSpeed) {
      const factor = maxSpeed / speed;
      bullet.vx = scaledVx * factor;
      bullet.vy = scaledVy * factor;
    } else {
      bullet.vx = scaledVx;
      bullet.vy = scaledVy;
    }
  }

  private spawnChildBullets(
    state: GameState,
    source: BulletState,
    pendingBullets: PendingBullet[],
  ): void {
    for (const child of pendingBullets) {
      state.bullets.push({
        ...source,
        id: crypto.randomUUID(),
        x: source.x,
        y: source.y,
        vx: child.vx,
        vy: child.vy,
        damage: Math.max(1, Math.min(100, child.damage)),
        variant: child.variant,
        canEmitChildren: false,
        lifeFrames: child.lifeFrames ?? null,
        turretConfig: child.turretConfig ?? null,
        frameCount: 1,
        trailPoints: [{ x: source.x, y: source.y }],
      });
    }
  }
}
