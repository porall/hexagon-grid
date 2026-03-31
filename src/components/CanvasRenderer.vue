<template>
  <div class="canvas-container">
    <canvas
      ref="canvasRef"
      class="hexagon-canvas"
      @mousedown="handleMouseDown"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseUp"
      @wheel="handleWheel"
      @dblclick="handleDoubleClick"
    ></canvas>
    
    <!-- 选择框 -->
    <div
      v-if="isSelecting"
      class="selection-box"
      :style="selectionBoxStyle"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { usePixiInteraction } from '@/composables/usePixiInteraction';
import { useHexagonStore } from '@/stores/hexagonStore';

const store = useHexagonStore();
const canvasRef = ref<HTMLCanvasElement | null>(null);

const {
  visibleCount: _visibleCount,
  fps: _fps,
  memoryUsage: _memoryUsage,
  isSelecting,
  selectionBox,
  handleMouseDown,
  handleMouseMove,
  handleMouseUp,
  handleWheel
} = usePixiInteraction(canvasRef);

const selectionBoxStyle = computed(() => {
  const { startX, startY, endX, endY } = selectionBox.value;
  const left = Math.min(startX, endX);
  const top = Math.min(startY, endY);
  const width = Math.abs(endX - startX);
  const height = Math.abs(endY - startY);
  
  return {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`
  };
});

function handleDoubleClick(e: MouseEvent) {
  const rect = canvasRef.value?.getBoundingClientRect();
  if (!rect) return;
  
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  const worldX = (x - store.viewport.width / 2) / store.viewport.scale - store.viewport.x;
  const worldY = (y - store.viewport.height / 2) / store.viewport.scale - store.viewport.y;
  
  const searchRadius = store.config.hexRadius * 1.2;
  let closestHexId: string | null = null;
  let closestDist = Infinity;
  
  store.hexagons.forEach((hex, id) => {
    const dx = hex.x - worldX;
    const dy = hex.y - worldY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < searchRadius && dist < closestDist) {
      closestDist = dist;
      closestHexId = id;
    }
  });
  
  if (closestHexId) {
    emit('editHex', closestHexId);
  }
}

const emit = defineEmits<{
  (e: 'editHex', id: string): void;
}>();

onMounted(() => {
  store.setViewportSize(window.innerWidth, window.innerHeight);
  store.generateGrid();
});
</script>

<style scoped>
.canvas-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: #1a1a2e;
}

.hexagon-canvas {
  width: 100%;
  height: 100%;
  cursor: crosshair;
}

.selection-box {
  position: fixed;
  border: 2px dashed rgba(255, 215, 0, 0.8);
  background: rgba(255, 215, 0, 0.1);
  pointer-events: none;
  z-index: 10;
}
</style>