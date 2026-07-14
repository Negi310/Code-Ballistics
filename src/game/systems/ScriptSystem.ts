import type { GameState } from '../core/GameState';
import type { BulletState } from '../entities/BulletState';
import { createBulletScriptContext, limitVelocity, type PendingScriptBullet } from '../BulletScriptRuntime';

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
      const pendingBullets: PendingScriptBullet[] = [];
      const context = createBulletScriptContext(bullet, pendingBullets, { target });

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
    const velocity = limitVelocity(scaledVx, scaledVy, ScriptSystem.MAX_BULLET_SPEED);
    bullet.vx = velocity.vx;
    bullet.vy = velocity.vy;
  }

  private spawnChildBullets(
    state: GameState,
    source: BulletState,
    pendingBullets: PendingScriptBullet[],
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
