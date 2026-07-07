import type { BaseEntity } from './BaseEntity';

/** リソースボックス（破壊可能オブジェクト）の純粋なデータモデル */
export interface ResourceBoxState extends BaseEntity {
  type: 'RESOURCE_BOX';
  hp: number;
  vx: number;
  lastHitByPlayer?: boolean;
}

export function createResourceBoxState(x: number, y: number, vx: number): ResourceBoxState {
  return {
    id: crypto.randomUUID(),
    type: 'RESOURCE_BOX',
    active: true,
    x,
    y,
    width: 48,
    height: 48,
    hp: 50,
    vx,
  };
}
