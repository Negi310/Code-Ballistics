import type { BaseEntity } from './BaseEntity';

/** 弾（Bullet）の純粋なデータモデル */
export interface BulletState extends BaseEntity {
  type: 'BULLET';
  vx: number;
  vy: number;
  damage: number;
  isPlayerOwned: boolean;
  /** 追跡対象の機体ID */
  targetId: string | null;
  /** コンパイル済みのユーザースクリプト関数。null の場合はデフォルト直進 */
  compiledFn: ((context: BulletScriptContext) => void) | null;
  /** スクリプト内で参照する経過フレーム数 (t) */
  frameCount: number;
}

/** ユーザースクリプトに渡すコンテキストオブジェクト */
export interface BulletScriptContext {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  frameCount: number;
  damage: number;
  targetX: number;
  targetY: number;
  setVelocity: (vx: number, vy: number) => void;
  getEnemyX: () => number;
  getEnemyY: () => number;
  getX: () => number;
  getY: () => number;
  getTime: () => number;
  getDamage: () => number;
  setDamage: (d: number) => void;
  sin: typeof Math.sin;
  cos: typeof Math.cos;
  abs: typeof Math.abs;
  tan: typeof Math.tan;
  atan2: typeof Math.atan2;
  sqrt: typeof Math.sqrt;
  min: typeof Math.min;
  max: typeof Math.max;
  random: typeof Math.random;
}

export function createBulletState(
  x: number,
  y: number,
  isPlayerOwned: boolean,
  targetId: string | null,
  compiledFn: BulletState['compiledFn'],
): BulletState {
  return {
    id: crypto.randomUUID(),
    type: 'BULLET',
    active: true,
    x,
    y,
    width: 10,
    height: 10,
    vx: 0,
    vy: isPlayerOwned ? -5 : 5,
    damage: 10,
    isPlayerOwned,
    targetId,
    compiledFn,
    frameCount: 0,
  };
}

/** Object Pool 再利用時のリセット */
export function resetBulletState(
  bullet: BulletState,
  x: number,
  y: number,
  isPlayerOwned: boolean,
  targetId: string | null,
  compiledFn: BulletState['compiledFn'],
): void {
  bullet.active = true;
  bullet.x = x;
  bullet.y = y;
  bullet.vx = 0;
  bullet.vy = isPlayerOwned ? -5 : 5;
  bullet.damage = 10;
  bullet.isPlayerOwned = isPlayerOwned;
  bullet.targetId = targetId;
  bullet.compiledFn = compiledFn;
  bullet.frameCount = 0;
}
