// Pixi.js 渲染 composable - 性能优化版
import { ref, onMounted, onUnmounted } from 'vue';
import { useHexagonStore } from '@/stores/hexagonStore';
import { PixiRenderer } from '@/utils/pixiRenderer';
import { SpatialIndex } from '@/utils/spatialIndex';

export function usePixiInteraction(canvasRef: { value: HTMLCanvasElement | null }) {
  const store = useHexagonStore();
  const renderer = ref<PixiRenderer | null>(null);
  const spatialIndex = new SpatialIndex();
  const visibleCount = ref(0);
  const fps = ref(60);
  const memoryUsage = ref(0);

  const isDragging = ref(false);
  const isSelecting = ref(false);
  const draggedHexId = ref<string | null>(null);
  const dragOffset = ref({ x: 0, y: 0 });
  const selectionBox = ref({ startX: 0, startY: 0, endX: 0, endY: 0 });
  const lastMousePos = ref({ x: 0, y: 0 });
  const isPanning = ref(false);

  let animationFrameId: number | null = null;

  function initRenderer() {
    if (canvasRef.value) {
      renderer.value = new PixiRenderer(canvasRef.value);
    }
  }

  function startRenderLoop() {
    const render = async () => {
      if (renderer.value) {
        // 等待 Pixi 初始化完成
        await renderer.value.waitReady();
        
        // 初始化 spatialIndex
        const hexPositions = new Map<string, { x: number; y: number }>();
        store.hexagons.forEach((hex, id) => {
          hexPositions.set(id, { x: hex.x, y: hex.y });
        });
        renderer.value.updateSpatialIndex(hexPositions);
        
        visibleCount.value = renderer.value.render(
          store.hexagons,
          store.selectedIds,
          store.viewport,
          store.config.hexRadius
        );
        fps.value = renderer.value.getFPS();
        memoryUsage.value = renderer.value.getMemoryUsage();
      }
      animationFrameId = requestAnimationFrame(render);
    };
    render();
  }

  function handleMouseDown(e: MouseEvent) {
    const rect = canvasRef.value?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    lastMousePos.value = { x, y };

    if (e.button === 1 || (e.button === 0 && e.ctrlKey)) {
      isPanning.value = true;
    } else if (e.button === 0) {
      if (store.selectionMode === 'select' || store.selectionMode === 'deselect') {
        isSelecting.value = true;
        selectionBox.value = { startX: x, startY: y, endX: x, endY: y };
      } else {
        const hexId = findHexagonAtPoint(x, y);
        if (hexId) {
          if (!store.selectedIds.has(hexId)) {
            store.clearSelection();
            store.select(hexId);
          }
          isDragging.value = true;
          draggedHexId.value = hexId;
          const hex = store.hexagons.get(hexId);
          if (hex) {
            dragOffset.value = { x: x - hex.x, y: y - hex.y };
          }
        } else {
          store.clearSelection();
        }
      }
    }
  }

  function handleMouseMove(e: MouseEvent) {
    const rect = canvasRef.value?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (isPanning.value) {
      const dx = x - lastMousePos.value.x;
      const dy = y - lastMousePos.value.y;
      store.setViewport(
        store.viewport.x + dx / store.viewport.scale,
        store.viewport.y + dy / store.viewport.scale
      );
    } else if (isDragging.value && draggedHexId.value) {
      const hex = store.hexagons.get(draggedHexId.value);
      if (hex) {
        store.updateHexPosition(draggedHexId.value, x - dragOffset.value.x, y - dragOffset.value.y);
      }
    } else if (isSelecting.value) {
      selectionBox.value.endX = x;
      selectionBox.value.endY = y;
    }

    lastMousePos.value = { x, y };
  }

  function handleMouseUp(e: MouseEvent) {
    if (isSelecting.value) {
      const { startX, startY, endX, endY } = selectionBox.value;
      
      const scale = store.viewport.scale;
      const centerX = store.viewport.width / 2;
      const centerY = store.viewport.height / 2;
      
      const worldStartX = (startX - centerX) / scale - store.viewport.x;
      const worldStartY = (startY - centerY) / scale - store.viewport.y;
      const worldEndX = (endX - centerX) / scale - store.viewport.x;
      const worldEndY = (endY - centerY) / scale - store.viewport.y;

      const minX = Math.min(worldStartX, worldEndX);
      const maxX = Math.max(worldStartX, worldEndX);
      const minY = Math.min(worldStartY, worldEndY);
      const maxY = Math.max(worldStartY, worldEndY);
      
      const hexRadius = store.config.hexRadius;
      
      if (store.selectionMode === 'select' || e.shiftKey) {
        store.hexagons.forEach((hex, id) => {
          if (hex.x + hexRadius >= minX && hex.x - hexRadius <= maxX &&
              hex.y + hexRadius >= minY && hex.y - hexRadius <= maxY) {
            store.select(id);
          }
        });
      } else if (store.selectionMode === 'deselect') {
        store.hexagons.forEach((hex, id) => {
          if (hex.x + hexRadius >= minX && hex.x - hexRadius <= maxX &&
              hex.y + hexRadius >= minY && hex.y - hexRadius <= maxY) {
            store.deselect(id);
          }
        });
      }

      isSelecting.value = false;
    }

    isDragging.value = false;
    draggedHexId.value = null;
    isPanning.value = false;
  }

  function handleWheel(e: WheelEvent) {
    e.preventDefault();
    const delta = -e.deltaY * 0.001;
    const newScale = Math.max(0.1, Math.min(5, store.viewport.scale + delta));
    store.setZoom(newScale);
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.code === 'Space') {
      isPanning.value = true;
    }
  }

  function handleKeyUp(e: KeyboardEvent) {
    if (e.code === 'Space') {
      isPanning.value = false;
    }
  }

  function findHexagonAtPoint(screenX: number, screenY: number): string | null {
    const vp = store.viewport;
    const worldX = (screenX - vp.width / 2) / vp.scale - vp.x;
    const worldY = (screenY - vp.height / 2) / vp.scale - vp.y;

    const searchRadius = store.config.hexRadius * 1.2;
    let closestHex: string | null = null;
    let closestDist = Infinity;

    // 在附近区域搜索
    const buffer = searchRadius * 2;
    const nearbyIds = spatialIndex.queryRect(
      worldX - buffer, worldY - buffer,
      worldX + buffer, worldY + buffer
    );

    nearbyIds.forEach(id => {
      const hex = store.hexagons.get(id);
      if (hex) {
        const dx = hex.x - worldX;
        const dy = hex.y - worldY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < searchRadius && dist < closestDist) {
          closestDist = dist;
          closestHex = id;
        }
      }
    });

    return closestHex;
  }

  function handleResize() {
    if (renderer.value) {
      renderer.value.resize(window.innerWidth, window.innerHeight);
    }
    store.setViewportSize(window.innerWidth, window.innerHeight);
  }

  onMounted(() => {
    initRenderer();
    startRenderLoop();
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
  });

  onUnmounted(() => {
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
    }
    if (renderer.value) {
      renderer.value.destroy();
    }
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
  });

  return {
    visibleCount,
    fps,
    memoryUsage,
    isSelecting,
    selectionBox,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleWheel,
    handleResize
  };
}