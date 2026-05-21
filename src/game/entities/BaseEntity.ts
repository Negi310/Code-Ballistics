/**
 * 全エンティティが実装する共通インターフェース。
 * PIXI.js への依存は一切含まない純粋なデータモデル。
 */

export type EntityType = 'SHIP' | 'BULLET' | 'RESOURCE_BOX' | 'RESOURCE' | 'PARTICLE';

export interface BaseEntity {
  /** ユニークID（crypto.randomUUID() で生成）。RenderingレイヤーとのID紐付けに使用。 */
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: EntityType;
  /** Object Pool での再利用に使うアクティブフラグ */
  active: boolean;
}
