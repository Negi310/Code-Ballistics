import type { BaseEntity } from './BaseEntity.ts';
import { createRuntimeId } from '../../utils/runtimeId.ts';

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
    id: createRuntimeId(),
    type: 'RESOURCE',
    active: true,
    x,
    y,
    width: 28,
    height: 28,
    vy,
    isPlayerTarget,
    rotation: 0,
  };
}
