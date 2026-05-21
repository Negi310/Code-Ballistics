import type { GameState } from '../core/GameState';
import type { BulletState, BulletScriptContext } from '../entities/BulletState';

/** 1フレームあたりの最大スクリプト実行ステップ数 (無限ループ対策) */
const MAX_SCRIPT_STEPS_PER_FRAME = 1000;

export class ScriptSystem {
  private stepCount = 0;

  public fixedUpdate(state: GameState): void {
    this.stepCount = 0;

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
        setVelocity: (vx: number, vy: number) => this.setVelocity(bullet, vx, vy),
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
        // ステップ数制限 (シンプルなカウンター方式)
        if (this.stepCount < MAX_SCRIPT_STEPS_PER_FRAME) {
          bullet.compiledFn.call(context, context);
          this.stepCount++;
          // スクリプト実行後にvx/vyをコンテキストから反映
          bullet.vx = context.vx;
          bullet.vy = context.vy;
        }
      } catch (e) {
        console.warn('[ScriptSystem] Script error, disabling:', e);
        bullet.compiledFn = null;
      }

      bullet.frameCount++;
    }
  }

  private setVelocity(bullet: BulletState, vx: number, vy: number): void {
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
