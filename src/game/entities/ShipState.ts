import type { BaseEntity } from './BaseEntity';

export const DEFAULT_SHIP_SPEED = 0.75 * 2;

/** 機体（プレイヤー・敵）の純粋なデータモデル */
export interface ShipState extends BaseEntity {
  type: 'SHIP';
  hp: number;
  maxHp: number;
  vx: number;
  vy: number;
  speed: number;
  isPlayer: boolean;
  /** 弾発射後のクールダウンフレーム数 */
  charge: number;
  /** アンロック済みのスロット数 (1〜3) */
  unlockedSlots: number;
  /** 現在選択中のスロットインデックス (0〜2) */
  selectedSlot: number;

  // スキン情報（Renderer に渡す）
  color: number;
  shape: 'rect' | 'triangle' | 'diamond' | 'hexagon';
  pixelData?: number[];
}

export function createShipState(
  x: number,
  y: number,
  isPlayer: boolean,
  color: number,
  shape: ShipState['shape'] = 'rect',
  pixelData?: number[],
): ShipState {
  return {
    id: crypto.randomUUID(),
    type: 'SHIP',
    active: true,
    x,
    y,
    width: 52,
    height: 52,
    hp: 100,
    maxHp: 100,
    vx: 0,
    vy: 0,
    speed: DEFAULT_SHIP_SPEED,
    isPlayer,
    charge: 0,
    unlockedSlots: 1,
    selectedSlot: 0,
    color,
    shape,
    pixelData,
  };
}
