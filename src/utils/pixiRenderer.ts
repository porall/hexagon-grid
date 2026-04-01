// Pixi.js 渲染器 - 性能优化版
import { Application, Graphics, Container } from 'pixi.js';
import type { Hexagon, Viewport } from '@/types/hexagon';
import { SpatialIndex } from './spatialIndex';

export class PixiRenderer {
  private app!: Application;
  private hexContainer!: Container;
  private enabledGraphics!: Graphics;
  private disabledGraphics!: Graphics;
  private selectedGraphics!: Graphics;
  private spatialIndex!: SpatialIndex;
  private isReady = false;
  private initPromise: Promise<void> | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.spatialIndex = new SpatialIndex();
    this.app = new Application();
    
    // Pixi v8 使用异步初始化
    this.initPromise = this.app.init({
      canvas,
      width: window.innerWidth || 1920,
      height: window.innerHeight || 1080,
      backgroundColor: 0x1a1a2e,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    }).then(() => {
      this.isReady = true;
      this.hexContainer = new Container();
      this.enabledGraphics = new Graphics();
      this.disabledGraphics = new Graphics();
      this.selectedGraphics = new Graphics();
      this.app.stage.addChild(this.hexContainer);
      this.hexContainer.addChild(this.enabledGraphics);
      this.hexContainer.addChild(this.disabledGraphics);
      this.hexContainer.addChild(this.selectedGraphics);
    });
  }

  async waitReady(): Promise<void> {
    if (this.initPromise) {
      await this.initPromise;
    }
  }

  resize(width: number, height: number): void {
    if (this.app) {
      this.app.renderer.resize(width, height);
    }
  }

  updateSpatialIndex(hexagons: Map<string, { x: number; y: number }>): void {
    const positions = new Map<string, { x: number; y: number }>();
    hexagons.forEach((hex, id) => {
      positions.set(id, { x: hex.x, y: hex.y });
    });
    this.spatialIndex.rebuild(positions);
  }

  render(
    hexagons: Map<string, Hexagon>,
    selectedIds: Set<string>,
    viewport: Viewport,
    hexRadius: number
  ): number {
    if (!this.isReady || !this.app || !this.hexContainer || !this.spatialIndex) {
      return 0;
    }
    
    if (this.spatialIndex.getBounds().maxX === 0 && hexagons.size > 0) {
      this.updateSpatialIndex(hexagons);
    }

    const scale = viewport.scale;
    const centerX = viewport.width / 2;
    const centerY = viewport.height / 2;
    const buffer = hexRadius * 20;
    
    const visibleLeft = (-centerX / scale - viewport.x) - buffer;
    const visibleRight = (centerX / scale - viewport.x) + buffer;
    const visibleTop = (-centerY / scale - viewport.y) - buffer;
    const visibleBottom = (centerY / scale - viewport.y) + buffer;

    const visibleIds = this.spatialIndex.queryRect(
      visibleLeft, visibleTop, visibleRight, visibleBottom
    );

    this.hexContainer.position.set(viewport.width / 2, viewport.height / 2);
    this.hexContainer.scale.set(viewport.scale);
    this.hexContainer.position.x += viewport.x * viewport.scale;
    this.hexContainer.position.y += viewport.y * viewport.scale;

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

    this.enabledGraphics.clear();
    if (enabled.length > 0) {
      enabled.forEach(hex => {
        const points = this.getHexagonPoints(hex.x, hex.y, hexRadius);
        this.enabledGraphics.poly(points, true);
        this.enabledGraphics.fill({ color: hex.color ? this.hexToNumber(hex.color) : 0x4a90d9 });
        this.enabledGraphics.poly(points, true);
        this.enabledGraphics.stroke({ color: 0x2c5282, width: 1.5 / viewport.scale });
      });
    }

    this.disabledGraphics.clear();
    if (disabled.length > 0) {
      disabled.forEach(hex => {
        const points = this.getHexagonPoints(hex.x, hex.y, hexRadius);
        this.disabledGraphics.poly(points, true);
        this.disabledGraphics.fill({ color: 0x666666 });
        this.disabledGraphics.poly(points, true);
        this.disabledGraphics.stroke({ color: 0x444444, width: 1.5 / viewport.scale });
      });
    }

    this.selectedGraphics.clear();
    if (selectedIds.size > 0) {
      selectedIds.forEach(id => {
        const hex = hexagons.get(id);
        if (hex) {
          const points = this.getHexagonPoints(hex.x, hex.y, hexRadius + 2);
          this.selectedGraphics.poly(points, true);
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
    if (!this.app || !this.app.ticker) return 60;
    return Math.round(this.app.ticker.FPS);
  }

  getMemoryUsage(): number {
    return 0;
  }

  destroy(): void {
    if (this.app) {
      this.app.destroy(true);
    }
  }
}