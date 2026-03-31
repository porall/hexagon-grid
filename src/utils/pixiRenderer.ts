// Pixi.js 渲染器 - 性能优化版
import { Application, Graphics, Container } from 'pixi.js';
import type { Hexagon, Viewport } from '@/types/hexagon';
import { SpatialIndex } from './spatialIndex';

export class PixiRenderer {
  private app: Application;
  private hexContainer: Container;
  private enabledGraphics: Graphics;
  private disabledGraphics: Graphics;
  private selectedGraphics: Graphics;
  private spatialIndex: SpatialIndex;

  constructor(canvas: HTMLCanvasElement) {
    this.spatialIndex = new SpatialIndex();
    
    this.app = new Application();
    
    this.app.init({
      canvas,
      width: window.innerWidth || 1920,
      height: window.innerHeight || 1080,
      backgroundColor: 0x1a1a2e,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });

    this.hexContainer = new Container();
    this.enabledGraphics = new Graphics();
    this.disabledGraphics = new Graphics();
    this.selectedGraphics = new Graphics();
    
    this.app.stage.addChild(this.hexContainer);
    this.hexContainer.addChild(this.enabledGraphics);
    this.hexContainer.addChild(this.disabledGraphics);
    this.hexContainer.addChild(this.selectedGraphics);
  }

  resize(width: number, height: number): void {
    this.app.renderer.resize(width, height);
  }

  /**
   * 更新空间索引（只在新数据时调用）
   */
  updateSpatialIndex(hexagons: Map<string, Hexagon>): void {
    const positions = new Map<string, { x: number; y: number }>();
    hexagons.forEach((hex, id) => {
      positions.set(id, { x: hex.x, y: hex.y });
    });
    this.spatialIndex.rebuild(positions);
  }

  /**
   * 渲染 - 使用空间索引只渲染可见的六边形
   */
  render(
    hexagons: Map<string, Hexagon>,
    selectedIds: Set<string>,
    viewport: Viewport,
    hexRadius: number
  ): number {
    // 如果索引为空，用 hexagons 重建
    if (this.spatialIndex.getBounds().maxX === 0 && hexagons.size > 0) {
      this.updateSpatialIndex(hexagons);
    }
    // 计算可见区域
    const scale = viewport.scale;
    const centerX = viewport.width / 2;
    const centerY = viewport.height / 2;
    const buffer = hexRadius * 20;
    
    const visibleLeft = (-centerX / scale - viewport.x) - buffer;
    const visibleRight = (centerX / scale - viewport.x) + buffer;
    const visibleTop = (-centerY / scale - viewport.y) - buffer;
    const visibleBottom = (centerY / scale - viewport.y) + buffer;

    // 用空间索引查询可见的六边形（O(1) 而不是 O(n)）
    const visibleIds = this.spatialIndex.queryRect(
      visibleLeft, visibleTop, visibleRight, visibleBottom
    );

    // 更新容器变换
    this.hexContainer.position.set(viewport.width / 2, viewport.height / 2);
    this.hexContainer.scale.set(viewport.scale);
    this.hexContainer.position.x += viewport.x * viewport.scale;
    this.hexContainer.position.y += viewport.y * viewport.scale;

    // 只渲染可见的六边形！
    const enabled: Hexagon[] = [];
    const disabled: Hexagon[] = [];

    visibleIds.forEach(id => {
      const hex = hexagons.get(id);
      if (hex) {
        if (hex.enabled) {
          enabled.push(hex);
        } else {
          disabled.push(hex);
        }
      }
    });

    // 绘制启用的六边形
    this.enabledGraphics.clear();
    if (enabled.length > 0) {
      enabled.forEach(hex => {
        const points = this.getHexagonPoints(hex.x, hex.y, hexRadius);
        this.enabledGraphics.poly(points);
        this.enabledGraphics.fill({ color: hex.color ? this.hexToNumber(hex.color) : 0x4a90d9 });
        this.enabledGraphics.poly(points);
        this.enabledGraphics.stroke({ color: 0x2c5282, width: 1.5 / viewport.scale });
      });
    }

    // 绘制禁用的六边形
    this.disabledGraphics.clear();
    if (disabled.length > 0) {
      disabled.forEach(hex => {
        const points = this.getHexagonPoints(hex.x, hex.y, hexRadius);
        this.disabledGraphics.poly(points);
        this.disabledGraphics.fill({ color: 0x666666 });
        this.disabledGraphics.poly(points);
        this.disabledGraphics.stroke({ color: 0x444444, width: 1.5 / viewport.scale });
      });
    }

    // 绘制选中状态
    this.selectedGraphics.clear();
    if (selectedIds.size > 0) {
      selectedIds.forEach(id => {
        const hex = hexagons.get(id);
        if (hex) {
          const points = this.getHexagonPoints(hex.x, hex.y, hexRadius + 2);
          this.selectedGraphics.poly(points);
          this.selectedGraphics.stroke({ color: 0xffd700, width: 3 / viewport.scale });
        }
      });
    }

    return enabled.length + disabled.length;
  }

  private getHexagonPoints(x: number, y: number, radius: number): number[] {
    const points: number[] = [];
    for (let i = 0; i <= 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 6;
      points.push(x + radius * Math.cos(angle));
      points.push(y + radius * Math.sin(angle));
    }
    return points;
  }

  private hexToNumber(hex: string): number {
    return parseInt(hex.replace('#', ''), 16);
  }

  getFPS(): number {
    return Math.round(this.app.ticker.FPS);
  }

  getMemoryUsage(): number {
    return 0;
  }

  destroy(): void {
    this.app.destroy(true);
  }
}