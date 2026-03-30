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
  const { hexRadius, gap } = config;

  // 包含间距的有效半径
  const effectiveRadius = hexRadius + gap;

  // 六边形中心到中心的距离
  const hexWidth = effectiveRadius * Math.sqrt(3);
  const hexHeight = effectiveRadius * 2;

  // 计算网格范围（确保能覆盖 count 个六边形）
  const radiusInHexes = Math.ceil(Math.sqrt(count / (Math.PI * 0.75)));

  let id = 0;

  // 生成所有可能的六边形
  for (let q = -radiusInHexes; q <= radiusInHexes && id < count; q++) {
    for (let r = -radiusInHexes; r <= radiusInHexes && id < count; r++) {
      // 跳过超出范围的部分
      if (Math.abs(q + r) > radiusInHexes) continue;

      // 转换为像素坐标 (pointy-top 排列)
      const x = hexWidth * q;
      const y = hexHeight * 0.75 * r + hexWidth * 0.5 * q;

      hexagons.set(`hex_${id}`, { q, r, x, y });
      id++;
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