// 空间索引 - 用于快速查询六边形
import type { GridCell } from '@/types/hexagon';
import { GRID_CELL_SIZE } from '@/types/hexagon';

export class SpatialIndex {
  private grid: Map<string, GridCell> = new Map();
  private bounds: { minX: number; maxX: number; minY: number; maxY: number } = {
    minX: 0, maxX: 0, minY: 0, maxY: 0
  };

  /**
   * 获取网格坐标
   */
  private getCellKey(x: number, y: number): string {
    const cellX = Math.floor(x / GRID_CELL_SIZE);
    const cellY = Math.floor(y / GRID_CELL_SIZE);
    return `${cellX},${cellY}`;
  }

  /**
   * 更新空间索引
   */
  rebuild(hexagons: Map<string, { x: number; y: number }>): void {
    this.grid.clear();
    
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    hexagons.forEach((hex, id) => {
      const key = this.getCellKey(hex.x, hex.y);
      
      if (!this.grid.has(key)) {
        this.grid.set(key, { hexIds: new Set() });
      }
      this.grid.get(key)!.hexIds.add(id);

      // 更新边界
      minX = Math.min(minX, hex.x);
      maxX = Math.max(maxX, hex.x);
      minY = Math.min(minY, hex.y);
      maxY = Math.max(maxY, hex.y);
    });

    this.bounds = { minX, maxX, minY, maxY };
  }

  /**
   * 查询指定区域内的六边形
   */
  queryRect(
    startX: number,
    startY: number,
    endX: number,
    endY: number
  ): Set<string> {
    const result = new Set<string>();

    const minX = Math.min(startX, endX);
    const maxX = Math.max(startX, endX);
    const minY = Math.min(startY, endY);
    const maxY = Math.max(startY, endY);

    // 遍历所有可能重叠的网格单元格
    const startCellX = Math.floor(minX / GRID_CELL_SIZE);
    const endCellX = Math.floor(maxX / GRID_CELL_SIZE);
    const startCellY = Math.floor(minY / GRID_CELL_SIZE);
    const endCellY = Math.floor(maxY / GRID_CELL_SIZE);

    for (let cx = startCellX; cx <= endCellX; cx++) {
      for (let cy = startCellY; cy <= endCellY; cy++) {
        const key = `${cx},${cy}`;
        const cell = this.grid.get(key);
        if (cell) {
          cell.hexIds.forEach(id => result.add(id));
        }
      }
    }

    return result;
  }

  /**
   * 查询圆形区域内的六边形
   */
  queryCircle(centerX: number, centerY: number, radius: number): Set<string> {
    const result = new Set<string>();
    
    // 先用矩形快速排除
    const rectResult = this.queryRect(
      centerX - radius,
      centerY - radius,
      centerX + radius,
      centerY + radius
    );

    // 精确筛选圆形区域内的
    rectResult.forEach(id => {
      // 需要外部传入 hexagons 数据来精确计算
      result.add(id);
    });

    return result;
  }

  /**
   * 获取边界
   */
  getBounds() {
    return this.bounds;
  }
}