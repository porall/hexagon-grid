<template>
  <div class="status-bar" :class="{ 'status-bar-collapsed': isCollapsed }">
    <!-- 折叠/展开按钮 -->
    <button class="toggle-btn" @click="toggleCollapse">
      <svg 
        width="12" 
        height="12" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        stroke-width="2"
        :style="{ transform: isCollapsed ? 'rotate(180deg)' : 'none' }"
      >
        <path d="M6 9l6 6 6-6"/>
      </svg>
    </button>
    
    <!-- 状态信息 -->
    <div class="status-content" v-if="!isCollapsed">
      <!-- 性能指标 -->
      <div class="status-group">
        <div class="status-item" :class="{ warning: fps < 30, critical: fps < 15 }" title="帧率">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="1" y="1" width="22" height="22" rx="2" ry="2"/>
            <path d="M7 12h4M11 8v8M15 8v8M19 12h-4"/>
          </svg>
          <span class="status-label">FPS</span>
          <span class="status-value">{{ fps }}</span>
        </div>
        
        <div class="status-item" :class="{ warning: memoryUsage > 200, critical: memoryUsage > 500 }" title="内存使用 (MB)">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="4" y="4" width="16" height="16" rx="2" ry="2"/>
            <rect x="9" y="9" width="6" height="6"/>
            <path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2"/>
          </svg>
          <span class="status-label">内存</span>
          <span class="status-value">{{ memoryUsage }} MB</span>
        </div>
      </div>
      
      <!-- 网格统计 -->
      <div class="status-group">
        <div class="status-item" title="总六边形数">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3.7 6.7L12 2l8.3 4.7L12 11.3 3.7 6.7z"/>
            <path d="M12 22V11.3M3.7 6.7v10.6L12 22l8.3-4.7V6.7"/>
          </svg>
          <span class="status-label">总数</span>
          <span class="status-value">{{ totalCount.toLocaleString() }}</span>
        </div>
        
        <div class="status-item" title="可见六边形数">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
          <span class="status-label">可见</span>
          <span class="status-value">{{ visibleCount.toLocaleString() }}</span>
        </div>
        
        <div class="status-item" :class="{ 'has-selection': selectedCount > 0 }" title="选中六边形数">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <path d="M7 12h10M12 7v10"/>
          </svg>
          <span class="status-label">选中</span>
          <span class="status-value">{{ selectedCount.toLocaleString() }}</span>
        </div>
      </div>
      
      <!-- 视口信息 -->
      <div class="status-group">
        <div class="status-item" title="缩放级别">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <path d="M21 21l-4.35-4.35"/>
            <path d="M11 8v6M8 11h6"/>
          </svg>
          <span class="status-label">缩放</span>
          <span class="status-value">{{ viewport.scale.toFixed(2) }}x</span>
        </div>
        
        <div class="status-item" title="视口位置">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <circle cx="12" cy="12" r="2"/>
            <path d="M12 8v8M8 12h8"/>
          </svg>
          <span class="status-label">位置</span>
          <span class="status-value">{{ viewport.x.toFixed(0) }}, {{ viewport.y.toFixed(0) }}</span>
        </div>
        
        <div class="status-item" title="视口尺寸">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <path d="M8 7v10M16 7v10M7 8h10M7 16h10"/>
          </svg>
          <span class="status-label">尺寸</span>
          <span class="status-value">{{ viewport.width }}×{{ viewport.height }}</span>
        </div>
      </div>
      
      <!-- 选择模式 -->
      <div class="status-group">
        <div class="status-item mode-indicator" :class="selectionModeClass" title="当前选择模式">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path v-if="selectionMode === 'select'" d="M3 3h18v18H3zM8 12h8"/>
            <path v-else-if="selectionMode === 'deselect'" d="M3 3h18v18H3zM8 12h8M12 8v8"/>
            <path v-else d="M3 3h18v18H3z"/>
          </svg>
          <span class="status-label">模式</span>
          <span class="status-value">{{ selectionModeText }}</span>
        </div>
      </div>
      
      <!-- 时间戳 -->
      <div class="status-group timestamp">
        <div class="status-item" title="当前时间">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 6v6l4 2"/>
          </svg>
          <span class="status-value">{{ currentTime }}</span>
        </div>
      </div>
    </div>
    
    <!-- 折叠状态下的精简信息 -->
    <div class="collapsed-status" v-else>
      <div class="collapsed-item" :class="{ warning: fps < 30, critical: fps < 15 }" title="FPS: {{ fps }}">
        {{ fps }} FPS
      </div>
      <div class="collapsed-item" title="内存: {{ memoryUsage }} MB">
        {{ memoryUsage }} MB
      </div>
      <div class="collapsed-item" :class="{ 'has-selection': selectedCount > 0 }" title="选中: {{ selectedCount }}">
        ✓{{ selectedCount }}
      </div>
      <div class="collapsed-item" title="缩放: {{ viewport.scale.toFixed(1) }}x">
        {{ viewport.scale.toFixed(1) }}x
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { 
  ref, 
  computed, 
  onMounted, 
  onUnmounted 
} from 'vue';
import type { Viewport, SelectionMode } from '@/types/hexagon';

interface Props {
  fps: number;
  memoryUsage: number;
  visibleCount: number;
  totalCount: number;
  selectedCount: number;
  viewport: Viewport;
  selectionMode: SelectionMode;
}

const props = defineProps<Props>();

// 状态
const isCollapsed = ref(false);
const currentTime = ref('');

// 计算属性
const selectionModeText = computed(() => {
  switch (props.selectionMode) {
    case 'select': return '选择';
    case 'deselect': return '取消选择';
    case 'invert': return '反选';
    default: return '无';
  }
});

const selectionModeClass = computed(() => {
  return `mode-${props.selectionMode}`;
});

// 方法
const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value;
};

const updateTime = () => {
  const now = new Date();
  currentTime.value = now.toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

// 生命周期
onMounted(() => {
  updateTime();
  const timer = setInterval(updateTime, 1000);
  
  onUnmounted(() => {
    clearInterval(timer);
  });
});
</script>

<style scoped>
.status-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: var(--color-surface);
  border-top: 1px solid var(--color-border);
  backdrop-filter: blur(10px);
  z-index: 99;
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 20px;
  transition: all var(--transition-normal);
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.2);
  height: 40px;
  overflow: hidden;
}

.status-bar-collapsed {
  height: 32px;
  padding: 6px 16px;
}

.toggle-btn {
  width: 20px;
  height: 20px;
  border: none;
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-sm);
  transition: all var(--transition-fast);
  flex-shrink: 0;
}

.toggle-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: scale(1.1);
}

.status-content {
  display: flex;
  align-items: center;
  gap: 20px;
  flex: 1;
  overflow: hidden;
}

.collapsed-status {
  display: flex;
  align-items: center;
  gap: 20px;
  flex: 1;
  overflow: hidden;
  font-size: 0.85rem;
  color: var(--color-text);
}

.collapsed-item {
  padding: 2px 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: var(--border-radius-sm);
  border: 1px solid transparent;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  white-space: nowrap;
}

.collapsed-item.has-selection {
  background: rgba(76, 175, 80, 0.1);
  border-color: rgba(76, 175, 80, 0.2);
  color: #4caf50;
}

.collapsed-item.warning {
  background: rgba(255, 152, 0, 0.1);
  border-color: rgba(255, 152, 0, 0.2);
  color: #ff9800;
}

.collapsed-item.critical {
  background: rgba(244, 67, 54, 0.1);
  border-color: rgba(244, 67, 54, 0.2);
  color: #f44336;
}

.status-group {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.status-group.timestamp {
  margin-left: auto;
  flex-shrink: 0;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: var(--border-radius-sm);
  border: 1px solid transparent;
  transition: all var(--transition-fast);
  min-width: fit-content;
}

.status-item:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-1px);
}

.status-item.warning {
  background: rgba(255, 152, 0, 0.1);
  border-color: rgba(255, 152, 0, 0.2);
}

.status-item.critical {
  background: rgba(244, 67, 54, 0.1);
  border-color: rgba(244, 67, 54, 0.2);
}

.status-item.has-selection {
  background: rgba(76, 175, 80, 0.1);
  border-color: rgba(76, 175, 80, 0.2);
}

.status-item.mode-indicator {
  background: rgba(102, 126, 234, 0.1);
  border-color: rgba(102, 126, 234, 0.2);
}

.status-item.mode-select {
  background: rgba(76, 175, 80, 0.1);
  border-color: rgba(76, 175, 80, 0.2);
}

.status-item.mode-deselect {
  background: rgba(244, 67, 54, 0.1);
  border-color: rgba(244, 67, 54, 0.2);
}

.status-item.mode-invert {
  background: rgba(255, 152, 0, 0.1);
  border-color: rgba(255, 152, 0, 0.2);
}

.status-label {
  font-size: 0.8rem;
  color: var(--color-text-secondary);
  text-transform: uppercase;
  font-weight: 500;
  letter-spacing: 0.5px;
}

.status-value {
  font-size: 0.85rem;
  color: var(--color-text);
  font-family: var(--font-mono);
  font-weight: 500;
  min-width: fit-content;
}

.status-item.warning .status-value {
  color: #ff9800;
}

.status-item.critical .status-value {
  color: #f44336;
}

.status-item.has-selection .status-value {
  color: #4caf50;
}

@media (max-width: 1200px) {
  .status-content {
    gap: 12px;
  }
  
  .status-group {
    gap: 8px;
  }
  
  .status-item {
    padding: 4px 6px;
  }
  
  .status-label {
    display: none;
  }
}

@media (max-width: 768px) {
  .status-bar {
    padding: 6px 12px;
    height: 36px;
  }
  
  .status-bar-collapsed {
    height: 30px;
  }
  
  .status-content {
    gap: 8px;
  }
  
  .timestamp {
    display: none;
  }
  
  .status-group:not(:first-child) {
    display: none;
  }
}
</style>