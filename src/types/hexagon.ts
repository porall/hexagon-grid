// 六边形网格类型定义

export interface Hexagon {
  id: string;
  q: number;          // axial 坐标
  r: number;          // axial 坐标
  x: number;          // 像素坐标 x
  y: number;          // 像素坐标 y
  enabled: boolean;   // 是否启用
  color?: string;     // 颜色
  text?: string;      // 文字
  value?: number;     // 数值
  data?: Record<string, unknown>;  // 自定义数据
}

export interface Viewport {
  x: number;          // 视口偏移 x
  y: number;          // 视口偏移 y
  width: number;      // 视口宽度
  height: number;     // 视口高度
  scale: number;      // 缩放级别
}

export interface GridConfig {
  hexRadius: number;       // 六边形半径
  orientation: 'flat' | 'pointy';  // 朝向
  hexCount: number;        // 数量
  gap: number;             // 间距
}

export type SelectionMode = 'select' | 'deselect' | 'invert' | 'none';

export interface SelectionBox {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface GridCell {
  hexIds: Set<string>;
}

// 空间索引网格大小
export const GRID_CELL_SIZE = 100;