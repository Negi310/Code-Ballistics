import React, { useEffect, useRef } from 'react';

interface BulletPreviewProps {
  code: string;
  color: number;
  style?: React.CSSProperties;
}

export const BulletPreview: React.FC<BulletPreviewProps> = ({ code, color, style }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Canvas size fixed for simulation
    const w = canvas.width = 300;
    const h = canvas.height = 400;

    // Clear
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, w, h);

    // Draw enemy marker
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(w / 2 - 10, 20, 20, 20);
    ctx.font = '10px monospace';
    ctx.fillText('TARGET', w / 2 - 16, 16);

    // Initial state
    const bullet = { x: w / 2, y: h - 40, vx: 0, vy: -5, frameCount: 0, damage: 10 };
    const target = { x: w / 2, y: 30 };

    let compiledFn: Function | null = null;
    try {
      compiledFn = new Function('context', code);
    } catch (e) {
      ctx.fillStyle = '#f43f5e';
      ctx.fillText('SYNTAX ERROR', 10, h / 2);
      return;
    }

    const path: { x: number, y: number }[] = [];

    // Simulate 120 frames
    for (let i = 0; i < 120; i++) {
      path.push({ x: bullet.x, y: bullet.y });

      const context = {
        x: bullet.x, y: bullet.y, vx: bullet.vx, vy: bullet.vy,
        t: bullet.frameCount * 0.01, frameCount: bullet.frameCount, damage: bullet.damage,
        targetX: target.x, targetY: target.y,
        setVelocity: (vx: number, vy: number) => { context.vx = vx; context.vy = vy; },
        getEnemyX: () => target.x, getEnemyY: () => target.y,
        getX: () => bullet.x, getY: () => bullet.y,
        getTime: () => bullet.frameCount, getDamage: () => bullet.damage,
        setDamage: (d: number) => { bullet.damage = d; },
        sin: Math.sin, cos: Math.cos, abs: Math.abs, tan: Math.tan, atan2: Math.atan2, sqrt: Math.sqrt,
        min: Math.min, max: Math.max, random: Math.random,
      };

      try {
        if (compiledFn) compiledFn.call(context, context);
      } catch (e) {
        break; // Stop simulating on error
      }

      // Apply velocity logic from ScriptSystem
      const maxSpeed = 15;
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

      if (bullet.y < -50 || bullet.x < -50 || bullet.x > w + 50) break;
    }

    // Draw path
    if (path.length > 0) {
      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length; i++) {
        ctx.lineTo(path[i].x, path[i].y);
      }
      ctx.strokeStyle = '#' + color.toString(16).padStart(6, '0');
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.stroke();

      // Draw final bullet position
      const last = path[path.length - 1];
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(last.x, last.y, 4, 0, Math.PI * 2);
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
