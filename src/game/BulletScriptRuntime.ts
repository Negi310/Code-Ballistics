import type { BulletScriptContext, BulletTurretConfig } from './entities/BulletState';

export interface ScriptableBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  frameCount: number;
  damage: number;
  variant: number;
  canEmitChildren: boolean;
}

export interface PendingScriptBullet {
  vx: number;
  vy: number;
  variant: number;
  damage: number;
  lifeFrames?: number | null;
  turretConfig?: BulletTurretConfig | null;
}

interface ScriptContextOptions {
  target: { x: number; y: number } | null;
  canQueueBullet?: () => boolean;
}

const clampDamage = (damage: number) => Math.max(1, Math.min(100, damage));

export const createBulletScriptContext = (
  bullet: ScriptableBullet,
  pendingBullets: PendingScriptBullet[],
  { target, canQueueBullet = () => true }: ScriptContextOptions,
): BulletScriptContext => {
  const targetX = target?.x ?? 0;
  const targetY = target?.y ?? 0;
  const context: BulletScriptContext = {
    x: bullet.x,
    y: bullet.y,
    vx: bullet.vx,
    vy: bullet.vy,
    t: bullet.frameCount * 0.01,
    frameCount: bullet.frameCount,
    damage: bullet.damage,
    targetX,
    targetY,
    setVelocity: (vx, vy) => {
      context.vx = vx;
      context.vy = vy;
    },
    emitBullet: (vx, vy, variant = 0, damage) => {
      if (!bullet.canEmitChildren || bullet.frameCount !== 0 || !canQueueBullet()) return;
      pendingBullets.push({ vx, vy, variant, damage: damage ?? bullet.damage });
    },
    deployTurret: (interval, duration, shotVx, shotVy, variant = 0, damage) => {
      if (!bullet.canEmitChildren || bullet.frameCount !== 0 || !canQueueBullet()) return;
      const childDamage = clampDamage(damage ?? bullet.damage);
      pendingBullets.push({
        vx: 0,
        vy: 0,
        variant,
        damage: childDamage,
        lifeFrames: Math.max(1, Math.floor(duration)),
        turretConfig: {
          interval: Math.max(1, Math.floor(interval)),
          shotVx,
          shotVy,
          variant,
          damage: childDamage,
        },
      });
    },
    getEnemyX: () => targetX,
    getEnemyY: () => targetY,
    getX: () => bullet.x,
    getY: () => bullet.y,
    getTime: () => bullet.frameCount,
    getDamage: () => bullet.damage,
    getVariant: () => bullet.variant,
    setDamage: (damage) => {
      bullet.damage = clampDamage(damage);
    },
    sin: Math.sin,
    cos: Math.cos,
    abs: Math.abs,
    tan: Math.tan,
    atan2: Math.atan2,
    sqrt: Math.sqrt,
    min: Math.min,
    max: Math.max,
    random: Math.random,
  };

  return context;
};

export const limitVelocity = (vx: number, vy: number, maxSpeed: number) => {
  const speed = Math.hypot(vx, vy);
  if (speed <= maxSpeed) return { vx, vy };
  const factor = maxSpeed / speed;
  return { vx: vx * factor, vy: vy * factor };
};

