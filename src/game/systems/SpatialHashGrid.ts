import type { BaseEntity } from '../entities/BaseEntity.ts';

export class SpatialHashGrid {
  private readonly cellSize: number;
  private cells: Map<string, BaseEntity[]> = new Map();

  constructor(cellSize: number = 80) {
    this.cellSize = cellSize;
  }

  private cellKey(cx: number, cy: number): string {
    return `${cx},${cy}`;
  }

  private getCellCoords(x: number, y: number): [number, number] {
    return [
      Math.floor(x / this.cellSize),
      Math.floor(y / this.cellSize),
    ];
  }

  public clear(): void {
    this.cells.clear();
  }

  public insert(entity: BaseEntity): void {
    const [cx, cy] = this.getCellCoords(entity.x, entity.y);
    const key = this.cellKey(cx, cy);
    const cell = this.cells.get(key);
    if (cell) {
      cell.push(entity);
    } else {
      this.cells.set(key, [entity]);
    }
  }

  /** 指定座標の周囲 3x3 セルのエンティティを返す */
  public getNearby(x: number, y: number): BaseEntity[] {
    const [cx, cy] = this.getCellCoords(x, y);
    const result: BaseEntity[] = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const cell = this.cells.get(this.cellKey(cx + dx, cy + dy));
        if (cell) result.push(...cell);
      }
    }
    return result;
  }
}
