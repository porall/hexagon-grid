# Hexagon Grid - 六边形网格编辑器

一个高性能的交互式六边形网格可视化与编辑工具，支持大规模网格渲染、选择、拖拽等交互操作。

![Vue 3](https://img.shields.io/badge/Vue-3.4+-42b883?style=flat&logo=vue.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.4+-3178c6?style=flat&logo=typescript)
![Vite](https://img.shields.io/badge/Vite-5.1+-646CFF?style=flat&logo=vite)

## 功能特性

- **大规模网格渲染**: 支持高达 100,000 个六边形流畅渲染
- **空间索引优化**: 使用四叉树空间索引加速碰撞检测
- **多种交互模式**: 选择、取消选择、反选、拖拽、平移
- **属性编辑**: 双击编辑单个六边形的颜色、文字、数值等属性
- **数据导入导出**: 支持 JSON 格式的数据持久化
- **主题切换**: 支持明暗主题切换
- **快捷键支持**: 完整的键盘快捷键操作

## 技术栈

- **Vue 3** - Composition API
- **TypeScript** - 类型安全
- **Vite** - 极速开发体验
- **Pinia** - 状态管理
- **VueUse** - 组合式工具库

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 生产构建

```bash
npm run build
```

### 预览构建

```bash
npm run preview
```

## 项目结构

```
hexagon-grid/
├── src/
│   ├── components/        # Vue 组件
│   │   ├── CanvasRenderer.vue    # Canvas 渲染组件
│   │   ├── ControlPanel.vue    # 控制面板
│   │   ├── PropertyEditor.vue  # 属性编辑器
│   │   └── StatusBar.vue       # 状态栏
│   ├── composables/     # 组合式函数
│   │   └── useCanvasInteraction.ts  # Canvas 交互逻辑
│   ├── stores/           # Pinia 状态管理
│   │   └── hexagonStore.ts    # 六边形状态管理
│   ├── types/           # TypeScript 类型定义
│   │   └── hexagon.ts   # 六边形相关类型
│   ├── utils/           # 工具函数
│   │   ├── hexagonMath.ts      # 六边形数学计算
│   │   ├── renderer.ts         # Canvas 渲染器
│   │   └── spatialIndex.ts     # 空间索引
│   ├── App.vue          # 根组件
│   ├── main.ts          # 入口文件
│   └── style.css       # 全局样式
├── index.html          # HTML 模板
├── package.json       # 项目配置
├── tsconfig.json      # TypeScript 配置
└── vite.config.ts     # Vite 配置
```

## 核心概念

### 坐标系统

项目使用 **Axial 坐标系统** (q, r) 表示六边形位置：

```
      r
     /
 q  ——  s = -q - r
```

坐标系转换：
- **Axial → Pixel**: `x = radius * (3/2 * q)`, `y = radius * (sqrt(3)/2 * q + sqrt(3) * r)`
- **Pixel → Axial**: `q = (2/3 * x) / radius`, `r = (-1/3 * x + sqrt(3)/3 * y) / radius`

### 六边形朝向

- **flat-top** (平顶): 六边形顶点朝上/下
- **pointy-top** (尖顶): 六边形顶点朝左/右

### 空间索引

使用网格划分实现 O(1) 空间查询，避免遍历整个网格。

## 交互操作

| 操作 | 说明 |
|------|------|
| 鼠标左键拖拽 | 框选六边形 |
| Ctrl + 左键拖拽 | 平移画布 |
| 空格 + 拖拽 | 平移画布 |
| 鼠标滚轮 | 缩放 |
| 双击 | 编辑六边形属性 |
| 右键拖拽 | 拖拽单个六边形 |

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| Ctrl + 1 | 选择模式 |
| Ctrl + 2 | 取消选择模式 |
| Ctrl + A | 全选 |
| Ctrl + D | 清除选择 |
| Ctrl + I | 反选 |

## 配置选项

在控制面板中可以调整：

- **六边形半径**: 5-50px
- **网格方向**: 平顶 / 尖顶
- **六边形数��**: 100-100,000

## 数据格式

导出的 JSON 数据结构：

```json
{
  "hexagons": [
    {
      "id": "hex_0",
      "q": 0,
      "r": 0,
      "x": 0,
      "y": 0,
      "enabled": true,
      "color": "#4a90d9",
      "text": "",
      "value": 0
    }
  ],
  "config": {
    "hexRadius": 20,
    "orientation": "flat",
    "hexCount": 10000,
    "gap": 2
  }
}
```

## 性能优化

1. **批量渲染**: 使用 Path2D 批量绘制相同状态六边形
2. **视口裁剪**: 仅渲染可见区域内的六边形
3. **空间索引**: 网格划分加速碰撞检测
4. **Canvas 优化**: DPR 适配、离屏渲染

## 许可证

MIT License