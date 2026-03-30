// 六边形数学计算工具
import type { GridConfig } from '@/types/hexagon';

/**
 * 六边形顶点计算
 * flat-top 朝向（平顶六边形）
 */
export function getHexagonPoints(
  centerX: number,
  centerY: number,
  radius: number,
  orientation: 'flat' | 'pointy' = 'flat'
): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    points.push([x, y]);
  }
  return points;
}

/**
 * Axial 坐标转像素坐标
 */
export function axialToPixel(
  q: number,
  r: number,
  radius: number
): { x: number; y: number } {
  const x = radius * (3 / 2 * q);
  const y = radius * (Math.sqrt(3) / 2 * q + Math.sqrt(3) * r);
  return { x, y };
}

/**
 * 像素坐标转 Axial 坐标
 */
export function pixelToAxial(
  x: number,
  y: number,
  radius: number
): { q: number; r: number } {
  const q = (2 / 3 * x) / radius;
  const r = (-1 / 3 * x + Math.sqrt(3) / 3 * y) / radius;
  return { q, r };
}

/**
 * Axial 坐标四舍五入到最近的六边形
 */
export function axialRound(q: number, r: number): { q: number; r: number } {
  const s = -q - r;
  let rq = Math.round(q);
  let rr = Math.round(r);
  let rs = Math.round(s);

  const qDiff = Math.abs(rq - q);
  const rDiff = Math.abs(rr - r);
  const sDiff = Math.abs(rs - s);

  if (qDiff > rDiff && qDiff > sDiff) {
    rq = -rr - rs;
  } else if (rDiff > sDiff) {
    rr = -rq - rs;
  }

  return { q: rq, r: rr };
}

/**
 * 生成蜂巢状六边形网格
 * 从中心向外扩散生成指定数量
 */
export function generateHexagonGrid(
  count: number,
  config: GridConfig
): Map<string, { q: number; r: number; x: number; y: number }> {
  const hexagons = new Map<string, { q: number; r: number; x: number; y: number }>();
  const { hexRadius, orientation, gap } = config;

  // 半径增量（包含间距）
  const effectiveRadius = hexRadius + gap;

  // 计算需要多少圈才能达到指定数量
  let ring = 0;
  let total = 0;
  while (total < count) {
    ring++;
    const ringHexagons = 6 * ring;
    if (total + ringHexagons > count) break;
    total += ringHexagons;
  }

  // 生成六边形
  let id = 0;
  const maxId = count;

  // 中心六边形
  if (id < maxId) {
    const { x, y } = axialToPixel(0, 0, effectiveRadius);
    hexagons.set(`hex_${id}`, { q: 0, r: 0, x, y });
    id++;
  }

  // 外圈
  for (let r = 1; r <= ring && id < maxId; r++) {
    // 六个方向
    const directions = [
      { dq: 1, dr: -1 },  // 右
      { dq: 0, dr: -1 },  // 上右
      { dq: -1, dr: 0 },  // 上左
      { dq: -1, dr: 1 },  // 左
      { dq: 0, dr: 1 },   // 下左
      { dq: 1, dr: 0 },    // 下右
    ];

    for (const { dq, dr } of directions) {
      let q = 0, r_offset = 0;
      for (let i = 0; i < r && id < maxId; i++) {
        q += dq;
        r_offset += dr;
        const { x, y } = axialToPixel(q, r_offset, effectiveRadius);
        hexagons.set(`hex_${id}`, { q, r: r_offset, x, y });
        id++;
      }
    }
  }

  return hexagons;
}

/**
 * 检查点是否在六边形内
 */
export function isPointInHexagon(
  px: number,
  py: number,
  centerX: number,
  centerY: number,
  radius: number
): boolean {
  const dx = Math.abs(px - centerX);
  const dy = Math.abs(py - centerY);

  // 六边形的外接矩形快速排除
  const bound = radius * 0.866;
  if (dx > bound || dy > radius) return false;

  // 六边形精确检测
  return radius * 0.577 * bound - radius * 0.289 * dy - 0.5 * dx * radius >= 0;
}

/**
 * 计算两点之间的距离
 */
export function distance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

/**
 * 获取两点之间的夹角
 */
export function angle(x1: number, y1: number, x2: number, y2: number): number {
  return Math.atan2(y2 - y1, x2 - x1);
}