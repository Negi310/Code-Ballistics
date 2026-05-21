import type { GameState } from '../core/GameState';
import type { BulletState, BulletScriptContext } from '../entities/BulletState';


export class ScriptSystem {
  public fixedUpdate(state: GameState): void {
    for (const bullet of state.bullets) {
      if (!bullet.compiledFn) {
        // デフォルト挙動: 直進
        continue;
      }

      const target = bullet.isPlayerOwned ? state.enemyShip : state.playerShip;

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
        getEnemyX: () => target?.x ?? 0,
        getEnemyY: () => target?.y ?? 0,
        getX: () => bullet.x,
        getY: () => bullet.y,
        getTime: () => bullet.frameCount,
        getDamage: () => bullet.damage,
        setDamage: (d: number) => { bullet.damage = Math.max(1, Math.min(100, d)); },
        sin: Math.sin, cos: Math.cos, abs: Math.abs,
        tan: Math.tan, atan2: Math.atan2, sqrt: Math.sqrt,
        min: Math.min, max: Math.max, random: Math.random,
      };

      try {
        bullet.compiledFn.call(context, context);
        // スクリプト実行後にvx/vyをコンテキストから反映
        this.applyVelocity(bullet, context.vx, context.vy);
      } catch (e) {
        console.warn('[ScriptSystem] Script error, disabling:', e);
        bullet.compiledFn = null;
      }

      bullet.frameCount++;
    }
  }

  private applyVelocity(bullet: BulletState, vx: number, vy: number): void {
    const maxSpeed = 15;
    const speed = Math.sqrt(vx * vx + vy * vy);
    if (speed > maxSpeed) {
      const factor = maxSpeed / speed;
      bullet.vx = vx * factor;
      bullet.vy = vy * factor;
    } else {
      bullet.vx = vx;
      bullet.vy = vy;
    }
  }
}

