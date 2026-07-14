import { createBulletScriptContext, limitVelocity, type PendingScriptBullet } from '../BulletScriptRuntime';
import { CodeEngine } from '../CodeEngine';
import type { BulletTurretConfig } from '../entities/BulletState';

export interface PreviewPoint { x: number; y: number }

export interface PreviewTrajectory {
  variant: number;
  turretConfig: BulletTurretConfig | null;
  path: PreviewPoint[];
}

export interface PreviewSimulationResult {
  success: boolean;
  error?: string;
  trajectories: PreviewTrajectory[];
}

interface PreviewBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  frameCount: number;
  damage: number;
  variant: number;
  canEmitChildren: boolean;
  lifeFrames: number | null;
  turretConfig: BulletTurretConfig | null;
  path: PreviewPoint[];
}

const createChild = (source: PreviewBullet, child: PendingScriptBullet): PreviewBullet => ({
  x: source.x,
  y: source.y,
  vx: child.vx,
  vy: child.vy,
  frameCount: 1,
  damage: child.damage,
  variant: child.variant,
  canEmitChildren: false,
  lifeFrames: child.lifeFrames ?? null,
  turretConfig: child.turretConfig ?? null,
  path: [{ x: source.x, y: source.y }],
});

export const simulateBulletPreview = (
  code: string,
  width = 300,
  height = 400,
): PreviewSimulationResult => {
  const compiled = CodeEngine.parseAndCompile(code);
  if (!compiled.success || !compiled.compiledFn) {
    return { success: false, error: compiled.error, trajectories: [] };
  }

  const target = { x: width / 2, y: 30 };
  const bullets: PreviewBullet[] = [{
    x: width / 2,
    y: height - 40,
    vx: 0,
    vy: -5,
    frameCount: 0,
    damage: 10,
    variant: 0,
    canEmitChildren: true,
    lifeFrames: null,
    turretConfig: null,
    path: [],
  }];
  const maxBullets = 40;

  for (let frame = 0; frame < 180; frame++) {
    const bulletCount = bullets.length;
    for (let index = 0; index < bulletCount; index++) {
      const bullet = bullets[index];
      if (bullet.lifeFrames !== null && bullet.frameCount >= bullet.lifeFrames) continue;
      bullet.path.push({ x: bullet.x, y: bullet.y });

      const pendingBullets: PendingScriptBullet[] = [];
      if (bullet.turretConfig && bullet.frameCount > 0 && bullet.frameCount % bullet.turretConfig.interval === 0) {
        pendingBullets.push({
          vx: bullet.turretConfig.shotVx,
          vy: bullet.turretConfig.shotVy,
          variant: bullet.turretConfig.variant,
          damage: bullet.turretConfig.damage,
        });
      }

      const context = createBulletScriptContext(bullet, pendingBullets, {
        target,
        canQueueBullet: () => bullets.length + pendingBullets.length < maxBullets,
      });
      try {
        compiled.compiledFn.call(context, context);
      } catch {
        continue;
      }

      const velocity = limitVelocity(context.vx, context.vy, 15);
      bullet.vx = velocity.vx;
      bullet.vy = velocity.vy;
      bullet.x += bullet.vx;
      bullet.y += bullet.vy;
      bullet.frameCount++;
      bullets.push(...pendingBullets.map((child) => createChild(bullet, child)));
    }
  }

  return {
    success: true,
    trajectories: bullets.map(({ variant, turretConfig, path }) => ({ variant, turretConfig, path })),
  };
};

