<template>
  <div class="property-editor" :class="{ open: isOpen }">
    <div class="editor-header">
      <h3>属性编辑</h3>
      <button class="close-btn" @click="close">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>
    </div>
    
    <div class="editor-content" v-if="currentHex">
      <div class="form-group">
        <label>ID</label>
        <input type="text" :value="currentHex.id" disabled />
      </div>
      
      <div class="form-group">
        <label>坐标 (Q, R)</label>
        <div class="coord-inputs">
          <input 
            type="number" 
            :value="currentHex.q" 
            @input="updateCoord('q', $event)"
            placeholder="Q"
          />
          <input 
            type="number" 
            :value="currentHex.r" 
            @input="updateCoord('r', $event)"
            placeholder="R"
          />
        </div>
      </div>
      
      <div class="form-group">
        <label>像素位置 (X, Y)</label>
        <div class="coord-inputs">
          <input 
            type="number" 
            :value="Math.round(currentHex.x)" 
            @input="updatePos('x', $event)"
            placeholder="X"
          />
          <input 
            type="number" 
            :value="Math.round(currentHex.y)" 
            @input="updatePos('y', $event)"
            placeholder="Y"
          />
        </div>
      </div>
      
      <div class="form-group">
        <label>颜色</label>
        <div class="color-input">
          <input 
            type="color" 
            :value="currentHex.color || '#4a90d9'"
            @input="updateColor($event)"
          />
          <input 
            type="text" 
            :value="currentHex.color || '#4a90d9'"
            @input="updateColorText($event)"
            placeholder="#4a90d9"
          />
        </div>
      </div>
      
      <div class="form-group">
        <label>文字</label>
        <input 
          type="text" 
          :value="currentHex.text || ''"
          @input="updateText($event)"
          placeholder="输入文字"
        />
      </div>
      
      <div class="form-group">
        <label>数值</label>
        <input 
          type="number" 
          :value="currentHex.value ?? 0"
          @input="updateValue($event)"
          placeholder="0"
        />
      </div>
      
      <div class="form-group">
        <label class="checkbox-label">
          <input 
            type="checkbox" 
            :checked="currentHex.enabled"
            @change="toggleEnabled"
          />
          <span>启用状态</span>
        </label>
      </div>
      
      <div class="editor-actions">
        <button class="btn btn-primary" @click="applyChanges">应用</button>
        <button class="btn btn-secondary" @click="close">取消</button>
      </div>
    </div>
    
    <div class="editor-empty" v-else>
      <p>选择六边形以编辑属性</p>
      <p class="hint">双击六边形或从列表选择</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { useHexagonStore } from '@/stores/hexagonStore';

interface Props {
  hexId?: string;
}

const props = defineProps<Props>();

const store = useHexagonStore();
const isOpen = ref(false);
const editBuffer = ref<{ color?: string; text?: string; value?: number }>({});

const currentHex = computed(() => {
  if (props.hexId) {
    return store.hexagons.get(props.hexId);
  }
  return null;
});

watch(() => props.hexId, (newId) => {
  if (newId) {
    isOpen.value = true;
  }
});

function close() {
  isOpen.value = false;
}

function updateColor(e: Event) {
  const value = (e.target as HTMLInputElement).value;
  editBuffer.value.color = value;
  store.updateHexProperty(props.hexId!, 'color', value);
}

function updateColorText(e: Event) {
  const value = (e.target as HTMLInputElement).value;
  if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
    store.updateHexProperty(props.hexId!, 'color', value);
  }
}

function updateText(e: Event) {
  const value = (e.target as HTMLInputElement).value;
  store.updateHexProperty(props.hexId!, 'text', value);
}

function updateValue(e: Event) {
  const value = parseFloat((e.target as HTMLInputElement).value);
  if (!isNaN(value)) {
    store.updateHexProperty(props.hexId!, 'value', value);
  }
}

function updateCoord(coord: 'q' | 'r', e: Event) {
  const value = parseInt((e.target as HTMLInputElement).value);
  if (!isNaN(value) && currentHex.value) {
    const newRadius = store.config.hexRadius + store.config.gap;
    const x = newRadius * (3 / 2 * (coord === 'q' ? value : currentHex.value.q));
    const y = newRadius * (
      Math.sqrt(3) / 2 * (coord === 'q' ? value : currentHex.value.q) +
      Math.sqrt(3) * (coord === 'r' ? value : currentHex.value.r)
    );
    store.updateHexProperty(props.hexId!, coord === 'q' ? 'q' : 'r', value);
    store.updateHexPosition(props.hexId!, x, y);
  }
}

function updatePos(pos: 'x' | 'y', e: Event) {
  const value = parseFloat((e.target as HTMLInputElement).value);
  if (!isNaN(value)) {
    store.updateHexPosition(props.hexId!, pos === 'x' ? value : currentHex.value!.x, pos === 'y' ? value : currentHex.value!.y);
  }
}

function toggleEnabled() {
  if (props.hexId) {
    store.toggleHexEnabled(props.hexId);
  }
}

function applyChanges() {
  close();
}

defineExpose({ open: () => { isOpen.value = true; } });
</script>

<style scoped>
.property-editor {
  position: fixed;
  left: 20px;
  top: 50%;
  transform: translateY(-50%) translateX(-120%);
  width: 280px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-xl);
  backdrop-filter: blur(10px);
  z-index: 100;
  transition: all var(--transition-normal);
  overflow: hidden;
}

.property-editor.open {
  transform: translateY(-50%) translateX(0);
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border);
  background: rgba(255, 255, 255, 0.05);
}

.editor-header h3 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-text);
}

.close-btn {
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-sm);
  transition: all var(--transition-fast);
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.editor-content {
  padding: 16px;
}

.form-group {
  margin-bottom: 16px;
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-group > label {
  display: block;
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  margin-bottom: 6px;
  font-weight: 500;
}

.form-group input[type="text"],
.form-group input[type="number"] {
  width: 100%;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--color-border);
  border-radius: var(--border-radius-sm);
  color: var(--color-text);
  font-size: 0.9rem;
  outline: none;
  transition: all var(--transition-fast);
}

.form-group input[type="text"]:focus,
.form-group input[type="number"]:focus {
  border-color: var(--color-primary);
  background: rgba(255, 255, 255, 0.1);
}

.form-group input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.coord-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.color-input {
  display: flex;
  gap: 8px;
  align-items: center;
}

.color-input input[type="color"] {
  width: 40px;
  height: 36px;
  padding: 2px;
  border: 1px solid var(--color-border);
  border-radius: var(--border-radius-sm);
  cursor: pointer;
  background: transparent;
}

.color-input input[type="text"] {
  flex: 1;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.checkbox-label input[type="checkbox"] {
  width: 18px;
  height: 18px;
  accent-color: var(--color-primary);
}

.checkbox-label span {
  font-size: 0.9rem;
  color: var(--color-text);
}

.editor-actions {
  display: flex;
  gap: 8px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--color-border);
}

.btn {
  flex: 1;
  padding: 10px 16px;
  border: none;
  border-radius: var(--border-radius-sm);
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-primary {
  background: var(--color-primary);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: var(--color-text);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.15);
}

.editor-empty {
  padding: 40px 20px;
  text-align: center;
}

.editor-empty p {
  color: var(--color-text-secondary);
  margin: 0;
}

.editor-empty .hint {
  font-size: 0.85rem;
  margin-top: 8px;
  opacity: 0.7;
}

@media (max-width: 768px) {
  .property-editor {
    left: 10px;
    right: 10px;
    width: auto;
    transform: translateY(-120%);
  }
  
  .property-editor.open {
    transform: translateY(-50%);
  }
}
</style>