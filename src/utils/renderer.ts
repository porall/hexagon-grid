// Canvas 渲染器
import type { Hexagon, Viewport } from '@/types/hexagon';

export class HexagonRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr: number;
  private frameCount: number = 0;
  private fps: number = 60;
  private lastFpsUpdate: number = 0;
  private hexRadius: number = 20;
  private fpsUpdateInterval: number = 1000;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.dpr = window.devicePixelRatio || 1;
    this.resize();
  }

  setHexRadius(radius: number): void {
    this.hexRadius = radius;
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * this.dpr;
    this.canvas.height = rect.height * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);
  }

  /**
   * 渲染六边形网格
   */
  render(
    hexagons: Map<string, Hexagon>,
    selectedIds: Set<string>,
    viewport: Viewport,
    hexRadius: number
  ): number {
    this.hexRadius = hexRadius;
    const ctx = this.ctx;

    // 清空画布
    ctx.clearRect(0, 0, this.canvas.width / this.dpr, this.canvas.height / this.dpr);

    // 设置背景色
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, this.canvas.width / this.dpr, this.canvas.height / this.dpr);

    ctx.save();

    // 变换：先平移到中心
    const centerX = viewport.width / 2;
    const centerY = viewport.height / 2;
    ctx.translate(centerX, centerY);

    // 缩放
    ctx.scale(viewport.scale, viewport.scale);

    // 平移
    ctx.translate(viewport.x, viewport.y);

    // 计算可见区域
    const visibleLeft = -centerX / viewport.scale - viewport.x - hexRadius * 2;
    const visibleRight = centerX / viewport.scale - viewport.x + hexRadius * 2;
    const visibleTop = -centerY / viewport.scale - viewport.y - hexRadius * 2;
    const visibleBottom = centerY / viewport.scale - viewport.y + hexRadius * 2;

    // 绘制所有六边形
    let visibleCount = 0;
    const enabled: Hexagon[] = [];
    const disabled: Hexagon[] = [];

    hexagons.forEach(hex => {
      if (hex.x >= visibleLeft && hex.x <= visibleRight &&
          hex.y >= visibleTop && hex.y <= visibleBottom) {
        visibleCount++;
        if (hex.enabled) {
          enabled.push(hex);
        } else {
          disabled.push(hex);
        }
      }
    });

    // 批量绘制启用的六边形
    if (enabled.length > 0) {
      ctx.fillStyle = '#4a90d9';
      ctx.strokeStyle = '#2c5282';
      ctx.lineWidth = 1.5 / viewport.scale;

      ctx.beginPath();
      enabled.forEach(hex => {
        this.drawHexagonPath(ctx, hex.x, hex.y, hexRadius);
      });
      ctx.fill();
      ctx.stroke();
    }

    // 批量绘制禁用的六边形
    if (disabled.length > 0) {
      ctx.fillStyle = '#666666';
      ctx.strokeStyle = '#444444';
      ctx.lineWidth = 1.5 / viewport.scale;

      ctx.beginPath();
      disabled.forEach(hex => {
        this.drawHexagonPath(ctx, hex.x, hex.y, hexRadius);
      });
      ctx.fill();
      ctx.stroke();
    }

    // 绘制选中状态
    if (selectedIds.size > 0) {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 3 / viewport.scale;

      ctx.beginPath();
      selectedIds.forEach(id => {
        const hex = hexagons.get(id);
        if (hex) {
          this.drawHexagonPath(ctx, hex.x, hex.y, hexRadius + 2);
        }
      });
      ctx.stroke();
    }

    ctx.restore();

    // 计算 FPS
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsUpdate >= this.fpsUpdateInterval) {
      this.fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsUpdate));
      this.frameCount = 0;
      this.lastFpsUpdate = now;
    }

    return visibleCount;
  }

  private drawHexagonPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number
  ): void {
    ctx.moveTo(x + radius, y);
    for (let i = 1; i <= 6; i++) {
      const angle = (Math.PI / 3) * i;
      ctx.lineTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
    }
    ctx.closePath();
  }

  getFPS(): number {
    return this.fps;
  }

  getMemoryUsage(): number {
    if ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory) {
      return Math.round(
        (performance as unknown as { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize / 1048576
      );
    }
    return 0;
  }
}

// FPS 更新间隔
( HexagonRenderer.prototype as unknown as { fpsUpdateInterval: number }).fpsUpdateInterval = 1000;