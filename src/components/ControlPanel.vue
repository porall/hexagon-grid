<template>
  <div class="control-panel" :class="{ collapsed: isCollapsed }">
    <!-- 折叠/展开按钮 -->
    <button class="collapse-btn" @click="toggleCollapse">
      <svg 
        width="16" 
        height="16" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        stroke-width="2"
        :style="{ transform: isCollapsed ? 'rotate(180deg)' : 'none' }"
      >
        <path d="M9 18l6-6-6-6"/>
      </svg>
    </button>
    
    <!-- 面板内容 -->
    <div class="panel-content">
      <!-- 标题和操作 -->
      <div class="panel-header">
        <h3 class="panel-title">控制面板</h3>
        <div class="header-actions">
          <button class="action-btn" @click="showHelp = !showHelp" title="帮助">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01"/>
            </svg>
          </button>
          <button class="action-btn" @click="toggleTheme" title="切换主题">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="5"/>
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
            </svg>
          </button>
        </div>
      </div>
      
      <!-- 状态信息 -->
      <div class="status-section">
        <div class="status-item">
          <span class="status-label">总六边形数</span>
          <span class="status-value">{{ hexCount.toLocaleString() }}</span>
        </div>
        <div class="status-item">
          <span class="status-label">选中数量</span>
          <span class="status-value">{{ selectedCount.toLocaleString() }}</span>
        </div>
        <div class="status-item">
          <span class="status-label">缩放级别</span>
          <span class="status-value">{{ zoom.toFixed(1) }}x</span>
        </div>
        <div class="status-item">
          <span class="status-label">选择模式</span>
          <span class="status-value mode-badge" :class="selectionModeClass">
            {{ selectionModeText }}
          </span>
        </div>
      </div>
      
      <!-- 缩放控制 -->
      <div class="control-section">
        <h4 class="section-title">缩放控制</h4>
        <div class="zoom-controls">
          <button class="control-btn" @click="zoomOut" title="缩小">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 12h14"/>
            </svg>
          </button>
          <input
            v-model.number="localZoom"
            type="range"
            class="zoom-slider"
            min="0.1"
            max="5"
            step="0.1"
            @input="handleZoomChange"
          />
          <button class="control-btn" @click="zoomIn" title="放大">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
          </button>
          <button class="control-btn" @click="resetView" title="重置视图">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12a9 9 0 1018 0 9 9 0 10-18 0"/>
              <path d="M9 12h6M12 9v6"/>
            </svg>
          </button>
        </div>
      </div>
      
      <!-- 选择控制 -->
      <div class="control-section">
        <h4 class="section-title">选择控制</h4>
        <div class="select-controls">
          <div class="mode-buttons">
            <button 
              class="mode-btn" 
              :class="{ active: isSelectMode }"
              @click="setSelectMode"
              title="选择模式 (Ctrl+1)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <path d="M8 12h8"/>
              </svg>
              选择
            </button>
            <button 
              class="mode-btn" 
              :class="{ active: isDeselectMode }"
              @click="setDeselectMode"
              title="取消选择模式 (Ctrl+2)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <path d="M8 12h8M12 8v8"/>
              </svg>
              取消选择
            </button>
          </div>
          <div class="action-buttons">
            <button 
              class="action-btn full" 
              @click="clearSelection"
              :disabled="selectedCount === 0"
              title="清除选择 (Ctrl+D)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M8 12h8"/>
              </svg>
              清除选择
            </button>
            <button 
              class="action-btn full" 
              @click="invertSelection"
              title="反选 (Ctrl+I)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l-5-5 5-5M13.5 12H3"/>
              </svg>
              反选
            </button>
            <button 
              class="action-btn full" 
              @click="selectAll"
              title="全选 (Ctrl+A)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <path d="M7 12h10M12 7v10"/>
              </svg>
              全选
            </button>
          </div>
        </div>
      </div>
      
      <!-- 网格控制 -->
      <div class="control-section">
        <h4 class="section-title">网格控制</h4>
        <div class="grid-controls">
          <div class="form-group">
            <label class="form-label">六边形半径</label>
            <div class="slider-with-value">
              <input
                v-model.number="hexRadius"
                type="range"
                class="form-slider"
                min="5"
                max="50"
                step="1"
                @input="updateHexRadius"
              />
              <span class="slider-value">{{ hexRadius }}px</span>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">网格方向</label>
            <div class="radio-group">
              <label class="radio-option">
                <input
                  v-model="orientation"
                  type="radio"
                  value="flat"
                  @change="updateOrientation"
                />
                <span class="radio-label">平顶</span>
              </label>
              <label class="radio-option">
                <input
                  v-model="orientation"
                  type="radio"
                  value="pointy"
                  @change="updateOrientation"
                />
                <span class="radio-label">尖顶</span>
              </label>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">六边形数量</label>
            <div class="slider-with-value">
              <input
                v-model.number="hexCountInput"
                type="range"
                class="form-slider"
                min="100"
                max="100000"
                step="100"
                @input="updateHexCount"
              />
              <input
                v-model.number="hexCountInput"
                type="number"
                class="count-input"
                min="100"
                max="100000"
                @change="updateHexCount"
              />
            </div>
          </div>
          <button class="action-btn full regenerate" @click="generateGrid">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M23 4v6h-6M1 20v-6h6"/>
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
            </svg>
            重新渲染
          </button>
        </div>
      </div>
      
      <!-- 数据操作 -->
      <div class="control-section">
        <h4 class="section-title">数据操作</h4>
        <div class="data-controls">
          <button class="action-btn full" @click="importData">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5-5 5 5M12 15V5"/>
            </svg>
            导入数据
          </button>
          <button class="action-btn full" @click="exportData" :disabled="hexCount === 0">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
            </svg>
            导出数据
          </button>
          <button class="action-btn full" @click="showStats = !showStats">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 20v-6M18 20v-12M6 20V8"/>
            </svg>
            {{ showStats ? '隐藏统计' : '显示统计' }}
          </button>
        </div>
        
        <!-- 统计信息 -->
        <div v-if="showStats" class="stats-section">
          <div class="stats-item">
            <span class="stats-label">启用数:</span>
            <span class="stats-value">{{ enabledCount.toLocaleString() }}</span>
          </div>
          <div class="stats-item">
            <span class="stats-label">禁用数:</span>
            <span class="stats-value">{{ disabledCount.toLocaleString() }}</span>
          </div>
        </div>
      </div>
      
      <!-- 快捷键提示 -->
      <div v-if="showHelp" class="help-section">
        <h4 class="section-title">快捷键</h4>
        <div class="shortcut-list">
          <div class="shortcut-item">
            <kbd>Ctrl</kbd> + <kbd>A</kbd>
            <span>全选</span>
          </div>
          <div class="shortcut-item">
            <kbd>Ctrl</kbd> + <kbd>D</kbd>
            <span>清除选择</span>
          </div>
          <div class="shortcut-item">
            <kbd>Ctrl</kbd> + <kbd>I</kbd>
            <span>反选</span>
          </div>
          <div class="shortcut-item">
            <kbd>Ctrl</kbd> + <kbd>鼠标拖拽</kbd>
            <span>区域选择</span>
          </div>
          <div class="shortcut-item">
            <kbd>Shift</kbd> + <kbd>鼠标拖拽</kbd>
            <span>区域反选</span>
          </div>
          <div class="shortcut-item">
            <kbd>空格</kbd> + <kbd>拖拽</kbd>
            <span>平移画布</span>
          </div>
          <div class="shortcut-item">
            <kbd>鼠标滚轮</kbd>
            <span>缩放</span>
          </div>
          <div class="shortcut-item">
            <kbd>Ctrl</kbd> + <kbd>1</kbd>
            <span>选择模式</span>
          </div>
          <div class="shortcut-item">
            <kbd>Ctrl</kbd> + <kbd>2</kbd>
            <span>取消选择模式</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { 
  ref, 
  computed, 
  onMounted, 
  onUnmounted,
  watch
} from 'vue';
import { useHexagonStore } from '@/stores/hexagonStore';
import { storeToRefs } from 'pinia';

const store = useHexagonStore();
const { hexagons, viewport, config } = storeToRefs(store);

// 状态
const isCollapsed = ref(false);
const showHelp = ref(false);
const showStats = ref(false);
const hexRadius = ref(store.config.hexRadius);
const orientation = ref(store.config.orientation);
const hexCountInput = ref(store.config.hexCount);
const localZoom = ref(store.viewport.scale);

// 计算属性
const hexCount = computed(() => store.hexCount);
const selectedCount = computed(() => store.selectedCount);
const enabledCount = computed(() => store.enabledCount);
const disabledCount = computed(() => store.disabledCount);
const zoom = computed(() => store.viewport.scale);

const selectionModeText = computed(() => {
  const mode = store.selectionMode;
  if (mode === 'select') return '选择';
  if (mode === 'deselect') return '取消选择';
  if (mode === 'invert') return '反选';
  return '无';
});

const selectionModeClass = computed(() => {
  return `mode-${store.selectionMode}`;
});

const isSelectMode = computed(() => store.selectionMode === 'select');
const isDeselectMode = computed(() => store.selectionMode === 'deselect');

const formattedHexCount = computed(() => {
  const count = hexCountInput.value;
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K`;
  }
  return count.toString();
});

// 方法
const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value;
};

const toggleTheme = () => {
  const isDark = document.documentElement.classList.contains('dark');
  if (isDark) {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light');
  } else {
    document.documentElement.classList.remove('light');
    document.documentElement.classList.add('dark');
  }
};

const handleZoomChange = () => {
  store.setZoom(localZoom.value);
};

const zoomIn = () => {
  const newZoom = Math.min(5, store.viewport.scale + 0.2);
  store.setZoom(newZoom);
  localZoom.value = newZoom;
};

const zoomOut = () => {
  const newZoom = Math.max(0.1, store.viewport.scale - 0.2);
  store.setZoom(newZoom);
  localZoom.value = newZoom;
};

const resetView = () => {
  store.setZoom(1);
  store.centerView();
  localZoom.value = 1;
};

const setSelectMode = () => {
  store.setSelectionMode('select');
};

const setDeselectMode = () => {
  store.setSelectionMode('deselect');
};

const selectAll = () => {
  store.selectAll();
};

const clearSelection = () => {
  store.clearSelection();
};

const invertSelection = () => {
  store.invertSelection();
};

const updateHexRadius = () => {
  store.config.hexRadius = hexRadius.value;
};

const updateOrientation = () => {
  store.config.orientation = orientation.value as 'flat' | 'pointy';
};

const updateHexCount = () => {
  store.config.hexCount = hexCountInput.value;
};

const generateGrid = () => {
  store.generateGrid();
};

const importData = () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        store.importData(content);
      };
      reader.readAsText(file);
    }
  };
  input.click();
};

const exportData = () => {
  const data = store.exportData();
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hexagon-grid.json';
  a.click();
  URL.revokeObjectURL(url);
};

// 监听 store 配置变化
watch(() => store.config.hexRadius, (newValue) => {
  hexRadius.value = newValue;
});

watch(() => store.config.orientation, (newValue) => {
  orientation.value = newValue;
});

watch(() => store.config.hexCount, (newValue) => {
  hexCountInput.value = newValue;
});

watch(() => store.viewport.scale, (newValue) => {
  localZoom.value = newValue;
});

// 键盘快捷键
const handleKeyDown = (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key === '1') {
    event.preventDefault();
    setSelectMode();
  }
  
  if ((event.ctrlKey || event.metaKey) && event.key === '2') {
    event.preventDefault();
    setDeselectMode();
  }
  
  if ((event.ctrlKey || event.metaKey) && event.key === 'a') {
    event.preventDefault();
    selectAll();
  }
  
  if ((event.ctrlKey || event.metaKey) && event.key === 'd') {
    event.preventDefault();
    clearSelection();
  }
  
  if ((event.ctrlKey || event.metaKey) && event.key === 'i') {
    event.preventDefault();
    invertSelection();
  }
};

// 生命周期
onMounted(() => {
  document.addEventListener('keydown', handleKeyDown);
});

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeyDown);
});
</script>

<style scoped>
.control-panel {
  position: fixed;
  top: 20px;
  right: 20px;
  width: 300px;
  max-height: calc(100vh - 100px);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-xl);
  backdrop-filter: blur(10px);
  z-index: 100;
  transition: all var(--transition-normal);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.control-panel.collapsed {
  width: 50px;
}

.collapse-btn {
  position: absolute;
  top: 10px;
  left: 10px;
  width: 30px;
  height: 30px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: var(--border-radius-sm);
  color: var(--color-text);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-fast);
  z-index: 10;
}

.collapse-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: scale(1.1);
}

.panel-content {
  padding: 12px;
  overflow-y: auto;
  flex: 1;
  opacity: 1;
  transition: opacity var(--transition-normal);
}

.control-panel.collapsed .panel-content {
  opacity: 0;
  pointer-events: none;
  overflow: hidden;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-right: 30px;
}

.panel-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-text);
}

.header-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: var(--border-radius-sm);
  color: var(--color-text);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-fast);
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

.action-btn.full {
  width: 100%;
  height: auto;
  padding: 8px 12px;
  justify-content: center;
  gap: 8px;
  font-size: 0.9rem;
}

.status-section {
  background: rgba(255, 255, 255, 0.05);
  border-radius: var(--border-radius-md);
  padding: 8px 10px;
  margin-bottom: 12px;
}

.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.status-item:last-child {
  margin-bottom: 0;
}

.status-label {
  font-size: 0.9rem;
  color: var(--color-text-secondary);
}

.status-value {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-text);
  font-family: var(--font-mono);
}

.mode-badge {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 500;
}

.mode-badge.mode-select {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
  border: 1px solid rgba(76, 175, 80, 0.3);
}

.mode-badge.mode-deselect {
  background: rgba(244, 67, 54, 0.2);
  color: #f44336;
  border: 1px solid rgba(244, 67, 54, 0.3);
}

.mode-badge.mode-invert {
  background: rgba(255, 152, 0, 0.2);
  color: #ff9800;
  border: 1px solid rgba(255, 152, 0, 0.3);
}

.mode-badge.mode-none {
  background: rgba(158, 158, 158, 0.2);
  color: #9e9e9e;
  border: 1px solid rgba(158, 158, 158, 0.3);
}

.control-section {
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-border);
}

.control-section:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.section-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.zoom-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.control-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: var(--border-radius-sm);
  color: var(--color-text);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-fast);
}

.control-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

.zoom-slider {
  flex: 1;
  height: 6px;
  -webkit-appearance: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  outline: none;
}

.zoom-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 20px;
  height: 20px;
  background: var(--color-primary);
  border-radius: 50%;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.zoom-slider::-webkit-slider-thumb:hover {
  transform: scale(1.2);
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.2);
}

.select-controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mode-buttons {
  display: flex;
  gap: 8px;
}

.mode-btn {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid var(--color-border);
  background: rgba(255, 255, 255, 0.05);
  border-radius: var(--border-radius-sm);
  color: var(--color-text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 0.9rem;
  transition: all var(--transition-fast);
}

.mode-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--color-text);
}

.mode-btn.active {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: white;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.grid-controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-group {
  margin-bottom: 12px;
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-label {
  display: block;
  font-size: 0.9rem;
  color: var(--color-text-secondary);
  margin-bottom: 6px;
}

.slider-with-value {
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-slider {
  flex: 1;
  height: 6px;
  -webkit-appearance: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  outline: none;
}

.form-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 18px;
  height: 18px;
  background: var(--color-secondary);
  border-radius: 50%;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.form-slider::-webkit-slider-thumb:hover {
  transform: scale(1.2);
  box-shadow: 0 0 0 4px rgba(118, 75, 162, 0.2);
}

.count-input {
  width: 70px;
  padding: 4px 8px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--color-border);
  border-radius: var(--border-radius-sm);
  color: var(--color-text);
  font-size: 0.85rem;
  font-family: var(--font-mono);
  text-align: center;
  outline: none;
}

.count-input:focus {
  border-color: var(--color-primary);
}

.slider-value {
  min-width: 50px;
  text-align: right;
  font-size: 0.9rem;
  color: var(--color-text);
  font-family: var(--font-mono);
}

.regenerate {
  margin-top: 12px;
  background: var(--color-primary);
  border-color: var(--color-primary);
}

.regenerate:hover {
  background: #5a6fd6;
}

.radio-group {
  display: flex;
  gap: 12px;
  margin-top: 4px;
}

.radio-option {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.radio-option input[type="radio"] {
  width: 16px;
  height: 16px;
  accent-color: var(--color-primary);
}

.radio-label {
  font-size: 0.9rem;
  color: var(--color-text);
}

.data-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stats-section {
  margin-top: 12px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: var(--border-radius-md);
  border: 1px solid var(--color-border);
}

.stats-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  font-size: 0.85rem;
}

.stats-item:last-child {
  margin-bottom: 0;
}

.stats-label {
  color: var(--color-text-secondary);
}

.stats-value {
  color: var(--color-text);
  font-family: var(--font-mono);
  font-weight: 500;
}

.help-section {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--color-border);
}

.shortcut-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}

.shortcut-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.shortcut-item:last-child {
  border-bottom: none;
}

.shortcut-item kbd {
  padding: 2px 6px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: var(--border-radius-sm);
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--color-text);
  min-width: fit-content;
}

.shortcut-item span {
  flex: 1;
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  text-align: right;
}

@media (max-width: 768px) {
  .control-panel {
    width: 280px;
    right: 10px;
    top: 10px;
  }
  
  .panel-content {
    padding: 15px;
  }
}
</style>