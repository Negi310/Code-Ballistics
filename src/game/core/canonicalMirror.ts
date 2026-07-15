import type { BulletScriptContext } from '../entities/BulletState';

function invert(value: number): number {
  return value === 0 ? 0 : -value;
}

/**
 * Executes an opponent's script in the coordinate system in which it was authored.
 * The opponent sees its own ship at the bottom of a world rotated by 180 degrees,
 * so both axes and both velocity components must be inverted together.
 */
export function createCanonicalMirrorContext(
  context: BulletScriptContext,
  worldWidth: number,
  worldHeight: number,
): BulletScriptContext {
  return {
    ...context,
    x: worldWidth - context.x,
    y: worldHeight - context.y,
    vx: invert(context.vx),
    vy: invert(context.vy),
    targetX: worldWidth - context.targetX,
    targetY: worldHeight - context.targetY,
    setVelocity: (vx, vy) => context.setVelocity(invert(vx), invert(vy)),
    emitBullet: (vx, vy, variant, damage) => (
      context.emitBullet(invert(vx), invert(vy), variant, damage)
    ),
    deployTurret: (interval, duration, shotVx, shotVy, variant, damage) => (
      context.deployTurret(
        interval,
        duration,
        invert(shotVx),
        invert(shotVy),
        variant,
        damage,
      )
    ),
    getEnemyX: () => worldWidth - context.getEnemyX(),
    getEnemyY: () => worldHeight - context.getEnemyY(),
    getX: () => worldWidth - context.getX(),
    getY: () => worldHeight - context.getY(),
  };
}
