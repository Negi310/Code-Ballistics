import type { BaseEntity } from './BaseEntity.ts';
import { createRuntimeId } from '../../utils/runtimeId.ts';

/** エフェクト用パーティクルの純粋なデータモデル */
export interface ParticleState extends BaseEntity {
  type: 'PARTICLE';
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

export function createParticleState(
  x: number,
  y: number,
  color: number,
  vx: number,
  vy: number,
  size: number,
  life: number,
): ParticleState {
  return {
    id: createRuntimeId(),
    type: 'PARTICLE',
    active: true,
    x,
    y,
    width: size,
    height: size,
    vx,
    vy,
    life,
    maxLife: life,
    color,
    size,
  };
}

/** Object Pool 再利用時のリセット */
export function resetParticleState(
  p: ParticleState,
  x: number,
  y: number,
  color: number,
  vx: number,
  vy: number,
  size: number,
  life: number,
): void {
  p.active = true;
  p.x = x;
  p.y = y;
  p.width = size;
  p.height = size;
  p.vx = vx;
  p.vy = vy;
  p.life = life;
  p.maxLife = life;
  p.color = color;
  p.size = size;
}
