import React, { useEffect, useRef } from 'react';
import { CodeEngine } from '../../game/CodeEngine';

interface BulletPreviewProps {
  code: string;
  color: number;
  style?: React.CSSProperties;
}

type PreviewTurretConfig = {
  interval: number;
  shotVx: number;
  shotVy: number;
  variant: number;
  damage: number;
};

type PreviewBullet = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  frameCount: number;
  damage: number;
  variant: number;
  canEmitChildren: boolean;
  lifeFrames: number | null;
  turretConfig: PreviewTurretConfig | null;
  path: { x: number; y: number }[];
};

export const BulletPreview: React.FC<BulletPreviewProps> = ({ code, color, style }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width = 300;
    const h = canvas.height = 400;
    const target = { x: w / 2, y: 30 };
    const compiled = CodeEngine.parseAndCompile(code);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(w / 2 - 10, 20, 20, 20);
    ctx.font = '10px monospace';
    ctx.fillText('TARGET', w / 2 - 16, 16);

    if (!compiled.success || !compiled.compiledFn) {
      ctx.fillStyle = '#f43f5e';
      ctx.fillText('SYNTAX ERROR', 10, h / 2);
      return;
    }

    const compiledFn = compiled.compiledFn;
    const bullets: PreviewBullet[] = [
      {
        x: w / 2,
        y: h - 40,
        vx: 0,
        vy: -5,
        frameCount: 0,
        damage: 10,
        variant: 0,
        canEmitChildren: true,
        lifeFrames: null,
        turretConfig: null,
        path: [],
      },
    ];
    const maxSpeed = 15;
    const maxBullets = 40;

    for (let frame = 0; frame < 180; frame++) {
      const bulletCount = bullets.length;

      for (let bulletIndex = 0; bulletIndex < bulletCount; bulletIndex++) {
        const bullet = bullets[bulletIndex];
        if (bullet.lifeFrames !== null && bullet.frameCount >= bullet.lifeFrames) continue;

        bullet.path.push({ x: bullet.x, y: bullet.y });

        const pendingBullets: PreviewBullet[] = [];
        if (bullet.turretConfig && bullet.frameCount > 0 && bullet.frameCount % bullet.turretConfig.interval === 0) {
          pendingBullets.push({
            x: bullet.x,
            y: bullet.y,
            vx: bullet.turretConfig.shotVx,
            vy: bullet.turretConfig.shotVy,
            frameCount: 1,
            damage: bullet.turretConfig.damage,
            variant: bullet.turretConfig.variant,
            canEmitChildren: false,
            lifeFrames: null,
            turretConfig: null,
            path: [{ x: bullet.x, y: bullet.y }],
          });
        }

        const context = {
          x: bullet.x,
          y: bullet.y,
          vx: bullet.vx,
          vy: bullet.vy,
          t: bullet.frameCount * 0.01,
          frameCount: bullet.frameCount,
          damage: bullet.damage,
          targetX: target.x,
          targetY: target.y,
          setVelocity: (vx: number, vy: number) => {
            context.vx = vx;
            context.vy = vy;
          },
          emitBullet: (vx: number, vy: number, variant: number = 0, damage?: number) => {
            if (!bullet.canEmitChildren || bullet.frameCount !== 0) return;
            if (bullets.length + pendingBullets.length >= maxBullets) return;
            pendingBullets.push({
              x: bullet.x,
              y: bullet.y,
              vx,
              vy,
              frameCount: 1,
              damage: damage ?? bullet.damage,
              variant,
              canEmitChildren: false,
              lifeFrames: null,
              turretConfig: null,
              path: [{ x: bullet.x, y: bullet.y }],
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
            if (bullets.length + pendingBullets.length >= maxBullets) return;
            pendingBullets.push({
              x: bullet.x,
              y: bullet.y,
              vx: 0,
              vy: 0,
              frameCount: 1,
              damage: damage ?? bullet.damage,
              variant,
              canEmitChildren: false,
              lifeFrames: Math.max(1, Math.floor(duration)),
              turretConfig: {
                interval: Math.max(1, Math.floor(interval)),
                shotVx,
                shotVy,
                variant,
                damage: Math.max(1, Math.min(100, damage ?? bullet.damage)),
              },
              path: [{ x: bullet.x, y: bullet.y }],
            });
          },
          getEnemyX: () => target.x,
          getEnemyY: () => target.y,
          getX: () => bullet.x,
          getY: () => bullet.y,
          getTime: () => bullet.frameCount,
          getDamage: () => bullet.damage,
          getVariant: () => bullet.variant,
          setDamage: (damage: number) => {
            bullet.damage = Math.max(1, Math.min(100, damage));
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

        try {
          compiledFn.call(context, context);
        } catch {
          continue;
        }

        const speed = Math.sqrt(context.vx * context.vx + context.vy * context.vy);
        if (speed > maxSpeed) {
          const factor = maxSpeed / speed;
          bullet.vx = context.vx * factor;
          bullet.vy = context.vy * factor;
        } else {
          bullet.vx = context.vx;
          bullet.vy = context.vy;
        }

        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        bullet.frameCount++;

        if (pendingBullets.length > 0) {
          bullets.push(...pendingBullets);
        }
      }
    }

    const baseColor = '#' + color.toString(16).padStart(6, '0');

    for (const bullet of bullets) {
      const path = bullet.path.filter(
        (point) => point.y > -50 && point.y < h + 50 && point.x > -50 && point.x < w + 50,
      );
      if (path.length === 0) continue;

      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length; i++) {
        ctx.lineTo(path[i].x, path[i].y);
      }
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = bullet.turretConfig ? 3.2 : bullet.variant === 0 ? 2.8 : 1.8;
      ctx.shadowBlur = bullet.turretConfig ? 14 : bullet.variant === 0 ? 12 : 7;
      ctx.shadowColor = baseColor;
      ctx.stroke();

      const last = path[path.length - 1];
      ctx.fillStyle = bullet.turretConfig ? '#ffd166' : bullet.variant === 0 ? '#ffffff' : baseColor;
      ctx.beginPath();
      ctx.arc(last.x, last.y, bullet.turretConfig ? 4.5 : bullet.variant === 0 ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [code, color]);

  return (
    <canvas
      ref={canvasRef}
      style={style || { border: '2px solid rgba(0,229,255,0.3)', borderRadius: 4, width: '100%', maxWidth: 300 }}
    />
  );
};
