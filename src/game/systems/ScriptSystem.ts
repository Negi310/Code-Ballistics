import type { GameState } from '../core/GameState';
import type { BulletState, BulletScriptContext, BulletTurretConfig } from '../entities/BulletState';
import {
  MAX_CHILD_BULLETS_PER_SOURCE_FRAME,
  MAX_BULLETS_AFTER_SCRIPT_SPAWN,
  MAX_TOTAL_BULLETS,
  sanitizeDamage,
  sanitizeTurretDuration,
  sanitizeTurretInterval,
  sanitizeVariant,
  sanitizeVelocity,
} from '../core/bulletSafety.ts';
import { createBulletRandom, createChildBulletSeed } from '../core/shotRandom.ts';
import { createRuntimeId } from '../../utils/runtimeId.ts';

type PendingBullet = {
  vx: number;
  vy: number;
  variant: number;
  damage: number;
  lifeFrames?: number | null;
  turretConfig?: BulletTurretConfig | null;
};

export class ScriptSystem {
  public fixedUpdate(state: GameState): void {
    // Children begin executing on the next frame. This also prevents a script from
    // extending the current iterator indefinitely by appending bullets to it.
    const frameBullets = [...state.bullets];
    for (const bullet of frameBullets) {
      let remainingChildBudget = MAX_CHILD_BULLETS_PER_SOURCE_FRAME;

      if (bullet.turretConfig && this.shouldFireTurretShot(bullet)) {
        const turret = bullet.turretConfig;
        const spawned = this.spawnChildBullets(state, bullet, [{
          vx: turret.shotVx,
          vy: turret.shotVy,
          variant: turret.variant,
          damage: turret.damage,
        }], remainingChildBudget);
        remainingChildBudget -= spawned;
      }

      if (!bullet.compiledFn) {
        bullet.frameCount++;
        continue;
      }

      const target = bullet.isPlayerOwned ? state.enemyShip : state.playerShip;
      const pendingBullets: PendingBullet[] = [];
      const currentVelocity = sanitizeVelocity(bullet.vx, bullet.vy)
        ?? { vx: 0, vy: bullet.isPlayerOwned ? -5 : 5 };
      bullet.damage = sanitizeDamage(bullet.damage) ?? 10;

      const context: BulletScriptContext = {
        x: bullet.x,
        y: bullet.y,
        vx: currentVelocity.vx,
        vy: currentVelocity.vy,
        t: bullet.frameCount * 0.01,
        frameCount: bullet.frameCount,
        damage: bullet.damage,
        targetX: target?.x ?? 0,
        targetY: target?.y ?? 0,
        setVelocity: (vx: number, vy: number) => {
          const velocity = sanitizeVelocity(vx, vy);
          if (!velocity) return;
          context.vx = velocity.vx;
          context.vy = velocity.vy;
        },
        emitBullet: (vx: number, vy: number, variant: number = 0, damage?: number) => {
          if (
            !bullet.canEmitChildren
            || bullet.frameCount !== 0
            || pendingBullets.length >= remainingChildBudget
          ) return;

          const velocity = sanitizeVelocity(vx, vy);
          const safeVariant = sanitizeVariant(variant);
          const safeDamage = sanitizeDamage(damage ?? bullet.damage);
          if (!velocity || safeVariant === null || safeDamage === null) return;
          pendingBullets.push({
            ...velocity,
            variant: safeVariant,
            damage: safeDamage,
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
          if (
            !bullet.canEmitChildren
            || bullet.frameCount !== 0
            || pendingBullets.length >= remainingChildBudget
          ) return;

          const safeInterval = sanitizeTurretInterval(interval);
          const safeDuration = sanitizeTurretDuration(duration);
          const shotVelocity = sanitizeVelocity(shotVx, shotVy);
          const safeVariant = sanitizeVariant(variant);
          const safeDamage = sanitizeDamage(damage ?? bullet.damage);
          if (
            safeInterval === null
            || safeDuration === null
            || !shotVelocity
            || safeVariant === null
            || safeDamage === null
          ) return;

          pendingBullets.push({
            vx: 0,
            vy: 0,
            variant: safeVariant,
            damage: safeDamage,
            lifeFrames: safeDuration,
            turretConfig: {
              interval: safeInterval,
              shotVx: shotVelocity.vx,
              shotVy: shotVelocity.vy,
              variant: safeVariant,
              damage: safeDamage,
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
        setDamage: (damage: number) => {
          const safeDamage = sanitizeDamage(damage);
          if (safeDamage === null) return;
          bullet.damage = safeDamage;
          context.damage = safeDamage;
        },
        sin: Math.sin, cos: Math.cos, abs: Math.abs,
        tan: Math.tan, atan2: Math.atan2, sqrt: Math.sqrt,
        min: Math.min, max: Math.max,
        random: () => {
          const value = bullet.random();
          return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
        },
      };

      try {
        bullet.compiledFn.call(context, context);
        this.applyVelocity(bullet, context.vx, context.vy);
      } catch (error) {
        console.warn('[ScriptSystem] Script error, disabling:', error);
        bullet.compiledFn = null;
        pendingBullets.length = 0;
      }

      if (pendingBullets.length > 0 && remainingChildBudget > 0) {
        this.spawnChildBullets(state, bullet, pendingBullets, remainingChildBudget);
      }

      bullet.frameCount++;
    }
  }

  private shouldFireTurretShot(bullet: BulletState): boolean {
    if (!bullet.turretConfig) return false;
    const interval = sanitizeTurretInterval(bullet.turretConfig.interval);
    return interval !== null && bullet.frameCount > 0 && bullet.frameCount % interval === 0;
  }

  private applyVelocity(bullet: BulletState, vx: number, vy: number): void {
    const velocity = sanitizeVelocity(vx, vy);
    if (!velocity) {
      bullet.vx = 0;
      bullet.vy = bullet.isPlayerOwned ? -5 : 5;
      return;
    }
    bullet.vx = velocity.vx;
    bullet.vy = velocity.vy;
  }

  private spawnChildBullets(
    state: GameState,
    source: BulletState,
    pendingBullets: PendingBullet[],
    sourceBudget: number,
  ): number {
    let spawned = 0;
    for (const child of pendingBullets) {
      if (
        spawned >= sourceBudget
        || state.bullets.length >= MAX_BULLETS_AFTER_SCRIPT_SPAWN
        || state.bullets.length >= MAX_TOTAL_BULLETS
      ) break;

      const velocity = sanitizeVelocity(child.vx, child.vy);
      const damage = sanitizeDamage(child.damage);
      const variant = sanitizeVariant(child.variant);
      if (!velocity || damage === null || variant === null) continue;

      const randomSeed = createChildBulletSeed(source.randomSeed, source.childSequence++);
      state.bullets.push({
        ...source,
        id: createRuntimeId(),
        x: source.x,
        y: source.y,
        vx: velocity.vx,
        vy: velocity.vy,
        damage,
        variant,
        canEmitChildren: false,
        lifeFrames: child.lifeFrames ?? null,
        turretConfig: child.turretConfig ?? null,
        frameCount: 1,
        trailPoints: [{ x: source.x, y: source.y }],
        randomSeed,
        random: createBulletRandom(randomSeed),
        childSequence: 0,
      });
      spawned++;
    }
    return spawned;
  }
}
