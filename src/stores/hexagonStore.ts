// 六边形状态管理
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Hexagon, Viewport, GridConfig, SelectionMode } from '@/types/hexagon';
import { generateHexagonGrid, axialToPixel } from '@/utils/hexagonMath';
import { SpatialIndex } from '@/utils/spatialIndex';

export const useHexagonStore = defineStore('hexagon', () => {
  // 状态
  const hexagons = ref<Map<string, Hexagon>>(new Map());
  const selectedIds = ref<Set<string>>(new Set());
  const viewport = ref<Viewport>({
    x: 0,
    y: 0,
    width: window.innerWidth,
    height: window.innerHeight,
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
  }

  function centerView(): void {
    // 中心在 (0,0)，所以视口偏移应该是 0
    viewport.value.x = 0;
    viewport.value.y = 0;
    viewport.value.scale = 1;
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
    // 计算属性
    hexCount,
    selectedCount,
    selectedHexagons,
    enabledCount,
    disabledCount,
    // 方法
    generateGrid,
    rebuildSpatialIndex,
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