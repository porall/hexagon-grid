<template>
  <div id="app">
    <CanvasRenderer @editHex="handleEditHex" />
    <ControlPanel />
    <StatusBar 
      :fps="fps"
      :memory-usage="memoryUsage"
      :visible-count="visibleCount"
      :total-count="store.hexCount"
      :selected-count="store.selectedCount"
      :viewport="store.viewport"
      :selection-mode="store.selectionMode"
    />
    <PropertyEditor :hex-id="editingHexId" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useHexagonStore } from '@/stores/hexagonStore'
import CanvasRenderer from '@/components/CanvasRenderer.vue'
import ControlPanel from '@/components/ControlPanel.vue'
import StatusBar from '@/components/StatusBar.vue'
import PropertyEditor from '@/components/PropertyEditor.vue'

const store = useHexagonStore()
const editingHexId = ref<string | undefined>(undefined)
const fps = ref(60)
const memoryUsage = ref(0)
const visibleCount = ref(0)

function handleEditHex(id: string) {
  editingHexId.value = id
}

// 监听 store 变化来更新性能数据
store.$subscribe(() => {
  // 强制更新
})

onMounted(() => {
  // 初始化性能监控
  setInterval(() => {
    if ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory) {
      memoryUsage.value = Math.round(
        (performance as unknown as { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize / 1048576
      );
    }
    visibleCount.value = store.hexCount; // 简化：显示总数
  }, 1000)
})
</script>

<style>
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>