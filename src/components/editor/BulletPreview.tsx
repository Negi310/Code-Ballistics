import React, { useEffect, useRef } from 'react';
import { simulateBulletPreview } from '../../game/preview/BulletPreviewSimulation';

interface BulletPreviewProps {
  code: string;
  color: number;
  style?: React.CSSProperties;
}

const WIDTH = 300;
const HEIGHT = 400;

export const BulletPreview: React.FC<BulletPreviewProps> = ({ code, color, style }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const simulation = simulateBulletPreview(code, WIDTH, HEIGHT);
    const baseColor = `#${color.toString(16).padStart(6, '0')}`;
    let animationFrame = 0;
    let startedAt = performance.now();

    const drawBackdrop = () => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.strokeStyle = 'rgba(101, 247, 255, 0.08)';
      ctx.lineWidth = 1;
      for (let y = 40; y < HEIGHT; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(WIDTH / 2 - 10, 20, 20, 20);
      ctx.font = '10px monospace';
      ctx.fillText('TARGET', WIDTH / 2 - 16, 16);
    };

    const visibleTrajectories = simulation.trajectories.map((trajectory) => ({
      ...trajectory,
      path: trajectory.path.filter(
        (point) => point.y > -50 && point.y < HEIGHT + 50 && point.x > -50 && point.x < WIDTH + 50,
      ),
    }));

    const render = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - startedAt) / 3200));
      drawBackdrop();

      if (!simulation.success) {
        ctx.fillStyle = '#f43f5e';
        ctx.fillText('SCRIPT ERROR', 10, HEIGHT / 2);
        ctx.fillText(simulation.error?.slice(0, 42) || 'UNKNOWN ERROR', 10, HEIGHT / 2 + 18);
        return;
      }

      for (const trajectory of visibleTrajectories) {
        const endIndex = Math.min(trajectory.path.length, Math.ceil(trajectory.path.length * progress));
        if (endIndex === 0) continue;
        const trailStart = Math.max(0, endIndex - 36);
        ctx.beginPath();
        ctx.moveTo(trajectory.path[trailStart].x, trajectory.path[trailStart].y);
        for (let index = trailStart + 1; index < endIndex; index++) {
          ctx.lineTo(trajectory.path[index].x, trajectory.path[index].y);
        }
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = trajectory.turretConfig ? 3.2 : trajectory.variant === 0 ? 2.8 : 1.8;
        ctx.shadowBlur = trajectory.turretConfig ? 14 : trajectory.variant === 0 ? 12 : 7;
        ctx.shadowColor = baseColor;
        ctx.stroke();

        const head = trajectory.path[endIndex - 1];
        ctx.fillStyle = trajectory.turretConfig ? '#ffd166' : trajectory.variant === 0 ? '#ffffff' : baseColor;
        ctx.beginPath();
        ctx.arc(head.x, head.y, trajectory.turretConfig ? 4.5 : trajectory.variant === 0 ? 4 : 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(101, 247, 255, 0.7)';
      ctx.fillText(progress < 1 ? 'SIMULATION // LIVE' : 'SIMULATION // REPLAY', 10, HEIGHT - 12);
      if (progress >= 1) startedAt = now + 450;
      animationFrame = requestAnimationFrame(render);
    };

    animationFrame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrame);
  }, [code, color]);

  return (
    <canvas
      ref={canvasRef}
      style={style || { border: '2px solid rgba(0,229,255,0.3)', borderRadius: 4, width: '100%', maxWidth: 300 }}
    />
  );
};
