// Canvas 渲染器
import type { Hexagon, Viewport } from '@/types/hexagon';
import { getHexagonPoints } from '@/utils/hexagonMath';

export class HexagonRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private offscreenCanvas: HTMLCanvasElement;
  private offscreenCtx: CanvasRenderingContext2D;
  private dpr: number;
  private lastRenderTime: number = 0;
  private frameCount: number = 0;
  private fps: number = 0;
  private fpsUpdateInterval: number = 1000;
  private lastFpsUpdate: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.dpr = window.devicePixelRatio || 1;

    // 创建离屏 Canvas
    this.offscreenCanvas = document.createElement('canvas');
    this.offscreenCtx = this.offscreenCanvas.getContext('2d', { alpha: false })!;

    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * this.dpr;
    this.canvas.height = rect.height * this.dpr;
    this.offscreenCanvas.width = this.canvas.width;
    this.offscreenCanvas.height = this.canvas.height;
    this.ctx.scale(this.dpr, this.dpr);
    this.offscreenCtx.scale(this.dpr, this.dpr);
  }

  /**
   * 渲染六边形网格
   */
  render(
    hexagons: Map<string, Hexagon>,
    selectedIds: Set<string>,
    viewport: Viewport
  ): number {
    const startTime = performance.now();

    // 清空画布
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.offscreenCtx.clearRect(0, 0, this.offscreenCanvas.width, this.offscreenCanvas.height);

    // 应用变换
    this.ctx.save();
    this.offscreenCtx.save();

    // 移动到视口中心
    const centerX = viewport.width / 2;
    const centerY = viewport.height / 2;
    this.ctx.translate(centerX, centerY);
    this.offscreenCtx.translate(centerX, centerY);

    // 缩放
    this.ctx.scale(viewport.scale, viewport.scale);
    this.offscreenCtx.scale(viewport.scale, viewport.scale);

    // 平移
    this.ctx.translate(viewport.x, viewport.y);
    this.offscreenCtx.translate(viewport.x, viewport.y);

    // 计算可见区域
    const visibleRect = {
      left: -centerX / viewport.scale - viewport.x,
      right: centerX / viewport.scale - viewport.x,
      top: -centerY / viewport.scale - viewport.y,
      bottom: centerY / viewport.scale - viewport.y
    };

    // 批量绘制
    let visibleCount = 0;
    const batchSize = 1000;
    const hexArray = Array.from(hexagons.values());

    for (let i = 0; i < hexArray.length; i += batchSize) {
      const batch = hexArray.slice(i, i + batchSize);
      
      // 绘制已启用的六边形
      this.ctx.beginPath();
      this.offscreenCtx.beginPath();
      
      batch.forEach(hex => {
        if (
          hex.x + 25 >= visibleRect.left &&
          hex.x - 25 <= visibleRect.right &&
          hex.y + 25 >= visibleRect.top &&
          hex.y - 25 <= visibleRect.bottom
        ) {
          visibleCount++;
          this.drawHexagonPath(this.ctx, hex.x, hex.y, hex.radius || 20);
          if (hex.enabled) {
            this.drawHexagonPath(this.offscreenCtx, hex.x, hex.y, hex.radius || 20);
          }
        }
      });

      // 填充和描边
      this.ctx.fillStyle = hex.enabled ? '#4a90d9' : '#666';
      this.ctx.fill();
      this.ctx.strokeStyle = '#2c5282';
      this.ctx.lineWidth = 1 / viewport.scale;
      this.ctx.stroke();

      this.offscreenCtx.fillStyle = '#3b7cc7';
      this.offscreenCtx.fill();
      this.offscreenCtx.strokeStyle = '#2c5282';
      this.offscreenCtx.lineWidth = 1 / viewport.scale;
      this.offscreenCtx.stroke();
    }

    // 绘制选中状态（叠加层）
    this.ctx.beginPath();
    selectedIds.forEach(id => {
      const hex = hexagons.get(id);
      if (hex) {
        this.drawHexagonPath(this.ctx, hex.x, hex.y, hex.radius || 20);
      }
    });
    this.ctx.strokeStyle = '#ffd700';
    this.ctx.lineWidth = 3 / viewport.scale;
    this.ctx.stroke();

    this.ctx.restore();
    this.offscreenCtx.restore();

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

  /**
   * 绘制选择框
   */
  drawSelectionBox(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    viewport: Viewport
  ): void {
    const centerX = viewport.width / 2;
    const centerY = viewport.height / 2;

    this.ctx.save();
    this.ctx.translate(centerX, centerY);
    this.ctx.scale(viewport.scale, viewport.scale);
    this.ctx.translate(viewport.x, viewport.y);

    this.ctx.strokeStyle = 'rgba(255, 215, 0, 0.8)';
    this.ctx.fillStyle = 'rgba(255, 215, 0, 0.1)';
    this.ctx.lineWidth = 2 / viewport.scale;
    this.ctx.lineDash = [5 / viewport.scale, 5 / viewport.scale];

    const x = Math.min(startX, endX);
    const y = Math.min(startY, endY);
    const w = Math.abs(endX - startX);
    const h = Math.abs(endY - startY);

    this.ctx.fillRect(x, y, w, h);
    this.ctx.strokeRect(x, y, w, h);

    this.ctx.restore();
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

  getLastRenderTime(): number {
    return this.lastRenderTime;
  }
}