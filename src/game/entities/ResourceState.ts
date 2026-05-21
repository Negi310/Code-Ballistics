import type { BaseEntity } from './BaseEntity';

/** リソースボックス破壊後にドロップするリソースの純粋なデータモデル */
export interface ResourceState extends BaseEntity {
  type: 'RESOURCE';
  vy: number;
  /** true ならプレイヤーに向かって落下する */
  isPlayerTarget: boolean;
  rotation: number;
}

export function createResourceState(
  x: number,
  y: number,
  vy: number,
  isPlayerTarget: boolean,
): ResourceState {
  return {
    id: crypto.randomUUID(),
    type: 'RESOURCE',
    active: true,
    x,
    y,
    width: 20,
    height: 20,
    vy,
    isPlayerTarget,
    rotation: 0,
  };
}
