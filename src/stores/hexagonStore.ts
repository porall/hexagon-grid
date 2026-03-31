// 六边形状态管理
import { defineStore } from 'pinia';
import { ref, computed, shallowRef } from 'vue';
import type { Hexagon, Viewport, GridConfig, SelectionMode } from '@/types/hexagon';
import { generateHexagonGrid } from '@/utils/hexagonMath';
import { SpatialIndex } from '@/utils/spatialIndex';

export const useHexagonStore = defineStore('hexagon', () => {
  // 状态
  const hexagons = shallowRef<Map<string, Hexagon>>(new Map());
  const selectedIds = shallowRef<Set<string>>(new Set());
  const viewport = ref<Viewport>({
    x: 0,
    y: 0,
    width: 0,  // 初始化为 0，后续在 generateGrid 时设置
    height: 0,
    scale: 1
  });
  const selectionMode = ref<SelectionMode>('select');
  const config = ref<GridConfig>({
    hexRadius: 20,
    orientation: 'flat',
    hexCount: 10000,
    gap: 2
  });

  // 空间索引
  const spatialIndex = new SpatialIndex();
  
  // 可见六边形缓存（性能关键！）
  const visibleHexIds = ref<Set<string>>(new Set());
  const lastViewportState = ref<string>('');

  // 计算属性
  const hexCount = computed(() => hexagons.value.size);
  const selectedCount = computed(() => selectedIds.value.size);
  
  const selectedHexagons = computed(() => {
    const result: Hexagon[] = [];
    selectedIds.value.forEach(id => {
      const hex = hexagons.value.get(id);
      if (hex) result.push(hex);
    });
    return result;
  });

  const enabledCount = computed(() => {
    let count = 0;
    hexagons.value.forEach(hex => {
      if (hex.enabled) count++;
    });
    return count;
  });

  const disabledCount = computed(() => {
    return hexagons.value.size - enabledCount.value;
  });

  // 方法
  function generateGrid(): void {
    // 确保视口大小已设置
    if (viewport.value.width === 0) {
      viewport.value.width = window.innerWidth || 1920;
      viewport.value.height = window.innerHeight || 1080;
    }
    
    const rawHexagons = generateHexagonGrid(config.value.hexCount, config.value);
    
    hexagons.value.clear();
    rawHexagons.forEach((hex, id) => {
      hexagons.value.set(id, {
        id,
        q: hex.q,
        r: hex.r,
        x: hex.x,
        y: hex.y,
        enabled: true
      });
    });

    rebuildSpatialIndex();
    centerView();
  }

  function rebuildSpatialIndex(): void {
    const positions = new Map<string, { x: number; y: number }>();
    hexagons.value.forEach((hex, id) => {
      positions.set(id, { x: hex.x, y: hex.y });
    });
    spatialIndex.rebuild(positions);
    // 生成网格后更新可见集
    updateVisibleHexes();
  }

  /**
   * 更新可见六边形缓存（只在视口变化时调用）
   */
  function updateVisibleHexes(): void {
    const vp = viewport.value;
    const scale = vp.scale;
    const radius = config.value.hexRadius;
    
    // 视口中心
    const centerX = vp.width / 2;
    const centerY = vp.height / 2;
    
    // 方案 A: 加缓冲区域，防止边界溢出
    const buffer = radius * 20;
    
    // 计算世界坐标系的可见区域
    const visibleLeft = (-centerX / scale - vp.x) - buffer;
    const visibleRight = (centerX / scale - vp.x) + buffer;
    const visibleTop = (-centerY / scale - vp.y) - buffer;
    const visibleBottom = (centerY / scale - vp.y) + buffer;

    // 用空间索引查询
    const newVisibleIds = spatialIndex.queryRect(
      visibleLeft, visibleTop, visibleRight, visibleBottom
    );
    
    visibleHexIds.value = newVisibleIds;
    lastViewportState.value = `${vp.x},${vp.y},${vp.scale},${vp.width},${vp.height}`;
  }

  /**
   * 检查视口是否变化，需要更新可见集
   */
  function checkViewportChanged(): boolean {
    const vp = viewport.value;
    const currentState = `${vp.x},${vp.y},${vp.scale},${vp.width},${vp.height}`;
    return currentState !== lastViewportState.value;
  }

  function centerView(): void {
    // 方案 C: 初始化时计算刚好能看完的缩放
    const bounds = spatialIndex.getBounds();
    if (bounds.maxX > bounds.minX) {
      const gridWidth = bounds.maxX - bounds.minX + 200; // 加边距
      const gridHeight = bounds.maxY - bounds.minY + 200;
      const neededScale = Math.min(
        viewport.value.width / gridWidth,
        viewport.value.height / gridHeight
      );
      viewport.value.scale = Math.max(0.1, Math.min(1, neededScale));
    }
    
    viewport.value.x = 0;
    viewport.value.y = 0;
  }

  function select(id: string): void {
    selectedIds.value.add(id);
  }

  function deselect(id: string): void {
    selectedIds.value.delete(id);
  }

  function toggleSelect(id: string): void {
    if (selectedIds.value.has(id)) {
      selectedIds.value.delete(id);
    } else {
      selectedIds.value.add(id);
    }
  }

  function selectAll(): void {
    hexagons.value.forEach((_, id) => {
      selectedIds.value.add(id);
    });
  }

  function clearSelection(): void {
    selectedIds.value.clear();
  }

  function invertSelection(): void {
    const allIds = Array.from(hexagons.value.keys());
    allIds.forEach(id => {
      if (selectedIds.value.has(id)) {
        selectedIds.value.delete(id);
      } else {
        selectedIds.value.add(id);
      }
    });
  }

  function selectInRect(startX: number, startY: number, endX: number, endY: number): void {
    const candidateIds = spatialIndex.queryRect(startX, startY, endX, endY);
    candidateIds.forEach(id => {
      selectedIds.value.add(id);
    });
  }

  function deselectInRect(startX: number, startY: number, endX: number, endY: number): void {
    const candidateIds = spatialIndex.queryRect(startX, startY, endX, endY);
    candidateIds.forEach(id => {
      selectedIds.value.delete(id);
    });
  }

  function updateHexPosition(id: string, x: number, y: number): void {
    const hex = hexagons.value.get(id);
    if (hex) {
      // 更新像素坐标，保留 axial 坐标
      hex.x = x;
      hex.y = y;
      rebuildSpatialIndex();
    }
  }

  function updateHexProperty<K extends keyof Hexagon>(
    id: string,
    key: K,
    value: Hexagon[K]
  ): void {
    const hex = hexagons.value.get(id);
    if (hex) {
      hex[key] = value;
    }
  }

  function updateManyHexProperties(
    ids: string[],
    updates: Partial<Hexagon>
  ): void {
    ids.forEach(id => {
      const hex = hexagons.value.get(id);
      if (hex) {
        Object.assign(hex, updates);
      }
    });
  }

  function toggleHexEnabled(id: string): void {
    const hex = hexagons.value.get(id);
    if (hex) {
      hex.enabled = !hex.enabled;
    }
  }

  function setSelectionMode(mode: SelectionMode): void {
    selectionMode.value = mode;
  }

  function setZoom(scale: number): void {
    viewport.value.scale = Math.max(0.1, Math.min(5, scale));
  }

  function setViewport(x: number, y: number): void {
    viewport.value.x = x;
    viewport.value.y = y;
  }

  function setViewportSize(width: number, height: number): void {
    viewport.value.width = width;
    viewport.value.height = height;
  }

  function exportData(): string {
    const data = Array.from(hexagons.value.values());
    return JSON.stringify({ hexagons: data, config: config.value }, null, 2);
  }

  function importData(jsonStr: string): void {
    try {
      const data = JSON.parse(jsonStr);
      if (data.hexagons) {
        hexagons.value.clear();
        data.hexagons.forEach((hex: Hexagon) => {
          hexagons.value.set(hex.id, hex);
        });
        rebuildSpatialIndex();
      }
      if (data.config) {
        config.value = { ...config.value, ...data.config };
      }
    } catch (e) {
      console.error('Import failed:', e);
    }
  }

  return {
    // 状态
    hexagons,
    selectedIds,
    viewport,
    selectionMode,
    config,
    // 性能优化
    visibleHexIds,
    // 计算属性
    hexCount,
    selectedCount,
    selectedHexagons,
    enabledCount,
    disabledCount,
    // 方法
    generateGrid,
    rebuildSpatialIndex,
    updateVisibleHexes,
    checkViewportChanged,
    centerView,
    select,
    deselect,
    toggleSelect,
    selectAll,
    clearSelection,
    invertSelection,
    selectInRect,
    deselectInRect,
    updateHexPosition,
    updateHexProperty,
    updateManyHexProperties,
    toggleHexEnabled,
    setSelectionMode,
    setZoom,
    setViewport,
    setViewportSize,
    exportData,
    importData
  };
});