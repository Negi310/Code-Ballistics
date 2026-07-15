import type { BaseEntity } from './BaseEntity.ts';
import { createBulletRandom } from '../core/shotRandom.ts';
import { createRuntimeId } from '../../utils/runtimeId.ts';

export interface BulletTrailPoint {
  x: number;
  y: number;
}

export interface BulletTurretConfig {
  interval: number;
  shotVx: number;
  shotVy: number;
  variant: number;
  damage: number;
}

/** 弾（Bullet）の純粋なデータモデル */
export interface BulletState extends BaseEntity {
  type: 'BULLET';
  vx: number;
  vy: number;
  damage: number;
  variant: number;
  canEmitChildren: boolean;
  lifeFrames: number | null;
  turretConfig: BulletTurretConfig | null;
  isPlayerOwned: boolean;
  /** 追跡対象の機体ID */
  targetId: string | null;
  /** コンパイル済みのユーザースクリプト関数。null の場合はデフォルト直進 */
  compiledFn: ((context: BulletScriptContext) => void) | null;
  /** スクリプト内で参照する経過フレーム数 (t) */
  frameCount: number;
  /** 軌跡描画用の最近位置 */
  trailPoints: BulletTrailPoint[];
  /** Authoritative shot seed plus a deterministic child path. */
  randomSeed: string;
  /** A private PRNG; never shared with another bullet. */
  random: () => number;
  /** Monotonic path component used to derive independent child PRNGs. */
  childSequence: number;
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
  emitBullet: (vx: number, vy: number, variant?: number, damage?: number) => void;
  deployTurret: (
    interval: number,
    duration: number,
    shotVx: number,
    shotVy: number,
    variant?: number,
    damage?: number,
  ) => void;
  getEnemyX: () => number;
  getEnemyY: () => number;
  getX: () => number;
  getY: () => number;
  getTime: () => number;
  getDamage: () => number;
  getVariant: () => number;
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
  variant: number = 0,
  canEmitChildren: boolean = true,
  lifeFrames: number | null = null,
  turretConfig: BulletTurretConfig | null = null,
  randomSeed: string = createRuntimeId(),
): BulletState {
  return {
    id: createRuntimeId(),
    type: 'BULLET',
    active: true,
    x,
    y,
    width: 18,
    height: 18,
    vx: 0,
    vy: isPlayerOwned ? -5 : 5,
    damage: 10,
    variant,
    canEmitChildren,
    lifeFrames,
    turretConfig,
    isPlayerOwned,
    targetId,
    compiledFn,
    frameCount: 0,
    trailPoints: [{ x, y }],
    randomSeed,
    random: createBulletRandom(randomSeed),
    childSequence: 0,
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
  variant: number = 0,
  canEmitChildren: boolean = true,
  lifeFrames: number | null = null,
  turretConfig: BulletTurretConfig | null = null,
  randomSeed: string = createRuntimeId(),
): void {
  bullet.active = true;
  bullet.x = x;
  bullet.y = y;
  bullet.vx = 0;
  bullet.vy = isPlayerOwned ? -5 : 5;
  bullet.damage = 10;
  bullet.variant = variant;
  bullet.canEmitChildren = canEmitChildren;
  bullet.lifeFrames = lifeFrames;
  bullet.turretConfig = turretConfig;
  bullet.isPlayerOwned = isPlayerOwned;
  bullet.targetId = targetId;
  bullet.compiledFn = compiledFn;
  bullet.frameCount = 0;
  bullet.trailPoints = [{ x, y }];
  bullet.randomSeed = randomSeed;
  bullet.random = createBulletRandom(randomSeed);
  bullet.childSequence = 0;
}
