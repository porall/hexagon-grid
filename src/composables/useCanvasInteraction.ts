// Canvas 交互逻辑
import { ref, onMounted, onUnmounted } from 'vue';
import { useHexagonStore } from '@/stores/hexagonStore';
import { HexagonRenderer } from '@/utils/renderer';
import { axialToPixel, pixelToAxial } from '@/utils/hexagonMath';
import type { Viewport } from '@/types/hexagon';

export function useCanvasInteraction(canvasRef: { value: HTMLCanvasElement | null }) {
  const store = useHexagonStore();
  const renderer = ref<HexagonRenderer | null>(null);
  const visibleCount = ref(0);
  const fps = ref(60);
  const memoryUsage = ref(0);

  // 交互状态
  const isDragging = ref(false);
  const isSelecting = ref(false);
  const draggedHexId = ref<string | null>(null);
  const dragOffset = ref({ x: 0, y: 0 });
  const selectionBox = ref({ startX: 0, startY: 0, endX: 0, endY: 0 });
  const lastMousePos = ref({ x: 0, y: 0 });
  const isPanning = ref(false);

  // 动画帧
  let animationFrameId: number | null = null;

  function initRenderer() {
    if (canvasRef.value) {
      renderer.value = new HexagonRenderer(canvasRef.value);
    }
  }

  function startRenderLoop() {
    const render = () => {
      if (renderer.value) {
        visibleCount.value = renderer.value.render(
          store.hexagons,
          store.selectedIds,
          store.viewport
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
      // 中键或 Ctrl+左键 = 平移
      isPanning.value = true;
    } else if (e.button === 0) {
      // 左键
      if (store.selectionMode === 'select' || store.selectionMode === 'deselect') {
        // 开始框选
        isSelecting.value = true;
        selectionBox.value = { startX: x, startY: y, endX: x, endY: y };
      } else {
        // 检查是否点击了六边形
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
            dragOffset.value = {
              x: x - hex.x,
              y: y - hex.y
            };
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
      // 拖拽六边形
      const hex = store.hexagons.get(draggedHexId.value);
      if (hex) {
        const newX = (x - dragOffset.value.x);
        const newY = (y - dragOffset.value.y);
        store.updateHexPosition(draggedHexId.value, newX, newY);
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
      
      // 转换屏幕坐标到世界坐标
      const worldStartX = (startX - store.viewport.width / 2) / store.viewport.scale - store.viewport.x;
      const worldStartY = (startY - store.viewport.height / 2) / store.viewport.scale - store.viewport.y;
      const worldEndX = (endX - store.viewport.width / 2) / store.viewport.scale - store.viewport.x;
      const worldEndY = (endY - store.viewport.height / 2) / store.viewport.scale - store.viewport.y;

      if (store.selectionMode === 'select' || e.shiftKey) {
        store.selectInRect(worldStartX, worldStartY, worldEndX, worldEndY);
      } else if (store.selectionMode === 'deselect') {
        store.deselectInRect(worldStartX, worldStartY, worldEndX, worldEndY);
      }

      isSelecting.value = false;
    }

    if (isDragging.value) {
      isDragging.value = false;
      draggedHexId.value = null;
    }

    if (isPanning.value) {
      isPanning.value = false;
    }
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
    // 转换屏幕坐标到世界坐标
    const worldX = (screenX - store.viewport.width / 2) / store.viewport.scale - store.viewport.x;
    const worldY = (screenY - store.viewport.height / 2) / store.viewport.scale - store.viewport.y;

    // 简化检测：遍历附近区域
    const searchRadius = store.config.hexRadius * 1.2;
    let closestHex: string | null = null;
    let closestDist = Infinity;

    store.hexagons.forEach((hex, id) => {
      const dx = hex.x - worldX;
      const dy = hex.y - worldY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < searchRadius && dist < closestDist) {
        closestDist = dist;
        closestHex = id;
      }
    });

    return closestHex;
  }

  function handleResize() {
    if (renderer.value) {
      renderer.value.resize();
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