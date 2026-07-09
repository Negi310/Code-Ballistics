import type { BaseEntity } from './BaseEntity';

/** リソースボックス（破壊可能オブジェクト）の純粋なデータモデル */
export interface ResourceBoxState extends BaseEntity {
  type: 'RESOURCE_BOX';
  hp: number;
  maxHp: number;
  durabilityLevel: number;
  vx: number;
  lastHitByPlayer?: boolean;
  hitOffsetY: number;
  hitVelocityY: number;
  label: string;
}

export function createResourceBoxState(
  x: number,
  y: number,
  vx: number,
  maxHp: number,
  durabilityLevel: number,
  label: string,
): ResourceBoxState {
  return {
    id: crypto.randomUUID(),
    type: 'RESOURCE_BOX',
    active: true,
    x,
    y,
    width: 48,
    height: 48,
    hp: maxHp,
    maxHp,
    durabilityLevel,
    vx,
    hitOffsetY: 0,
    hitVelocityY: 0,
    label,
  };
}
