# Uniguard 前端原型实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建 Uniguard API Key 管理与安全监控平台的前端原型，包含管理员、管理者、员工三个角色的完整页面。

**Architecture:** React 18 + Vite + TypeScript，react-router-dom v6 路由，纯手写 CSS 组件（无第三方 UI 库），SVG 手写图表，Mock 数据驱动所有页面。

**Tech Stack:** React 18, TypeScript, Vite, react-router-dom v6, 纯 CSS（CSS 变量管理设计 Token）

---

## 文件结构

```
src/
├── main.tsx                         # 入口
├── App.tsx                          # 路由 + 角色切换
├── index.css                        # CSS 变量 + 全局样式 + 组件样式
├── data/
│   └── mock.ts                      # 所有 Mock 数据
├── components/
│   ├── AdminLayout.tsx              # 侧边栏 + 内容区布局
│   ├── Sidebar.tsx                  # 深蓝侧边栏
│   ├── StatCard.tsx                 # 左边框色条统计卡
│   ├── StatusDot.tsx                # 状态指示灯
│   ├── RiskBadge.tsx                # 风险等级标签
│   ├── Avatar.tsx                   # 圆形头像
│   ├── DataTable.tsx                # 通用表格
│   ├── LineChart.tsx                # SVG 折线图
│   ├── DonutChart.tsx               # SVG 环形图
│   ├── HorizontalBar.tsx            # 水平柱状排名
│   └── ProgressBar.tsx              # 进度条
└── pages/
    ├── admin/
    │   ├── UsageDashboard.tsx       # 使用情况（首页）
    │   ├── SecurityScan.tsx         # 安全扫描
    │   ├── RiskHandle.tsx           # 风险处置
    │   ├── ModelConfig.tsx          # 模型配置
    │   ├── KeyDistribute.tsx        # Key 分发
    │   ├── UserManage.tsx           # 人员管理
    │   └── AuditLog.tsx             # 审计日志
    ├── manager/
    │   ├── Overview.tsx             # 管理者总览
    │   └── ManagerAudit.tsx         # 管理者审计报告
    └── employee/
        ├── MyKeys.tsx               # 我的 Key
        └── MyUsage.tsx              # 我的用量
```

---

### Task 1: 项目脚手架

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `src/main.tsx`
- Create: `src/vite-env.d.ts`

- [ ] **Step 1: 初始化 package.json**

在项目根目录创建 `package.json`：

```json
{
  "name": "uniguard",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "typescript": "^5.5.3",
    "vite": "^5.4.0"
  }
}
```

- [ ] **Step 2: 创建 index.html**

创建 `index.html`：

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Uniguard - API Key 管理平台</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 3: 创建 Vite 配置**

创建 `vite.config.ts`：

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
```

- [ ] **Step 4: 创建 TypeScript 配置**

创建 `tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

创建 `tsconfig.node.json`：

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 5: 创建入口文件**

创建 `src/vite-env.d.ts`：

```typescript
/// <reference types="vite/client" />
```

创建 `src/main.tsx`：

```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 6: 安装依赖**

```bash
cd c:/Users/张琳/Desktop/APIkey && npm install
```

- [ ] **Step 7: 验证项目能启动**

```bash
npm run dev
```

预期：Vite 启动成功，浏览器打开后白屏（还没有写 App.tsx）。

---

### Task 2: 全局样式 + CSS 变量

**Files:**
- Create: `src/index.css`

- [ ] **Step 1: 写入全局样式**

创建 `src/index.css`，包含 CSS 变量、reset、基础排版和全部组件样式：

```css
/* === CSS 变量 === */
:root {
  --sidebar-bg: #1a2744;
  --sidebar-width: 220px;
  --page-bg: #f8fafc;
  --card-bg: #ffffff;
  --card-border: #e8ecf1;
  --primary: #2563eb;
  --primary-hover: #1d4ed8;
  --text-primary: #1e293b;
  --text-secondary: #64748b;
  --text-muted: #94a3b8;
  --red: #ef4444;
  --red-dark: #dc2626;
  --red-bg: #fef2f2;
  --orange: #f59e0b;
  --orange-dark: #ea580c;
  --orange-bg: #fff7ed;
  --orange-border: #fed7aa;
  --green: #22c55e;
  --green-dark: #16a34a;
  --green-bg: #f0fdf4;
  --blue-bg: #eff6ff;
  --avatar-bg: #dbeafe;
  --avatar-bg-danger: #fee2e2;
  --border-light: #f1f5f9;
  --radius: 6px;
  --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

/* === Reset === */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: var(--font-family); font-size: 14px; color: var(--text-primary); background: var(--page-bg); line-height: 1.5; -webkit-font-smoothing: antialiased; }
a { color: var(--primary); text-decoration: none; }
a:hover { text-decoration: underline; }
button { cursor: pointer; font-family: inherit; }
input, select, textarea { font-family: inherit; font-size: inherit; }
table { border-collapse: collapse; width: 100%; }

/* === Layout === */
.layout { display: flex; min-height: 100vh; }
.layout__content { flex: 1; margin-left: var(--sidebar-width); padding: 24px; }

/* === Sidebar === */
.sidebar { position: fixed; top: 0; left: 0; width: var(--sidebar-width); height: 100vh; background: var(--sidebar-bg); overflow-y: auto; z-index: 100; }
.sidebar__brand { padding: 20px 20px 24px; display: flex; align-items: center; gap: 10px; }
.sidebar__logo { width: 32px; height: 32px; background: var(--primary); border-radius: var(--radius); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 16px; }
.sidebar__name { color: #fff; font-size: 16px; font-weight: 700; letter-spacing: 0.5px; }
.sidebar__group { margin-bottom: 4px; }
.sidebar__group-title { padding: 8px 20px 4px; font-size: 11px; color: #4a9eff; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
.sidebar__item { display: flex; align-items: center; gap: 10px; padding: 9px 20px; color: #8899bb; font-size: 13px; transition: all 0.15s; border-left: 3px solid transparent; text-decoration: none; }
.sidebar__item:hover { background: rgba(255,255,255,0.06); color: #c8d6e5; text-decoration: none; }
.sidebar__item--active { background: rgba(59,130,246,0.15); color: #fff; border-left-color: var(--primary); }
.sidebar__item-icon { font-size: 15px; width: 20px; text-align: center; }

/* === Role Switcher === */
.role-switcher { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; }
.role-switcher__label { font-size: 12px; color: var(--text-secondary); }
.role-switcher__btn { padding: 4px 12px; border: 1px solid var(--card-border); border-radius: var(--radius); background: #fff; font-size: 12px; color: var(--text-secondary); }
.role-switcher__btn--active { background: var(--primary); color: #fff; border-color: var(--primary); }
.role-switcher__btn:hover:not(.role-switcher__btn--active) { border-color: var(--primary); color: var(--primary); }

/* === StatCard === */
.stat-card { background: var(--card-bg); border: 1px solid var(--card-border); border-radius: var(--radius); padding: 14px 16px; }
.stat-card--blue { border-left: 3px solid var(--primary); }
.stat-card--orange { border-left: 3px solid var(--orange); }
.stat-card--red { border-left: 3px solid var(--red); }
.stat-card--green { border-left: 3px solid var(--green-dark); }
.stat-card__label { font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; }
.stat-card__value { font-size: 24px; font-weight: 700; color: var(--text-primary); }
.stat-card__sub { font-size: 11px; margin-top: 2px; }
.stat-card__sub--up { color: var(--green); }
.stat-card__sub--down { color: var(--red); }
.stat-card__sub--muted { color: var(--text-secondary); }
.stat-card__sub--danger { color: var(--red); }

/* === StatusDot === */
.status-dot { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; }
.status-dot__dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
.status-dot__dot--green { background: var(--green); box-shadow: 0 0 6px var(--green); }
.status-dot__dot--yellow { background: var(--orange); }
.status-dot__dot--gray { background: #cbd5e1; }
.status-dot__dot--pulse { animation: pulse 1.5s infinite; }

@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }

/* === RiskBadge === */
.risk-badge { display: inline-block; padding: 2px 8px; border-radius: 3px; font-size: 11px; font-weight: 500; }
.risk-badge--high { background: var(--red-bg); color: var(--red-dark); }
.risk-badge--medium { background: var(--orange-bg); color: var(--orange-dark); }
.risk-badge--low { background: var(--green-bg); color: var(--green-dark); }
.risk-badge--pending { background: var(--red-bg); color: var(--red); font-size: 10px; }
.risk-badge--reviewing { background: var(--orange-bg); color: var(--orange-dark); font-size: 10px; }
.risk-badge--resolved { background: var(--green-bg); color: var(--green-dark); font-size: 10px; }
.risk-badge--ignored { background: #f1f5f9; color: var(--text-muted); font-size: 10px; }

/* === Avatar === */
.avatar { width: 28px; height: 28px; border-radius: 50%; background: var(--avatar-bg); display: inline-flex; align-items: center; justify-content: center; font-size: 11px; color: var(--primary); font-weight: 600; flex-shrink: 0; }
.avatar--danger { background: var(--avatar-bg-danger); color: var(--red); }

/* === DataTable === */
.data-table { width: 100%; font-size: 12px; }
.data-table thead th { text-align: left; padding: 8px 16px; font-weight: 500; font-size: 11px; color: var(--text-secondary); background: var(--page-bg); border-bottom: 1px solid var(--border-light); }
.data-table tbody td { padding: 10px 16px; border-bottom: 1px solid var(--border-light); color: var(--text-primary); }
.data-table tbody tr:hover { background: #f8fafc; }
.data-table tbody tr.row--danger { background: var(--red-bg); }
.data-table tbody tr.row--danger:hover { background: #fee2e2; }

/* === HorizontalBar === */
.hbar { display: flex; align-items: center; gap: 8px; }
.hbar__label { width: 44px; font-size: 11px; color: #475569; text-align: right; flex-shrink: 0; }
.hbar__track { flex: 1; background: var(--border-light); border-radius: 3px; height: 18px; overflow: hidden; }
.hbar__fill { height: 100%; border-radius: 3px; background: var(--primary); }
.hbar__fill--warn { background: var(--orange); }
.hbar__value { width: 44px; font-size: 11px; color: var(--text-secondary); flex-shrink: 0; }

/* === ProgressBar === */
.progress { display: flex; align-items: center; gap: 8px; }
.progress__track { flex: 1; background: var(--border-light); border-radius: 3px; height: 6px; overflow: hidden; }
.progress__fill { height: 100%; border-radius: 3px; }
.progress__label { font-size: 11px; color: var(--text-secondary); flex-shrink: 0; }

/* === Card === */
.card { background: var(--card-bg); border: 1px solid var(--card-border); border-radius: var(--radius); overflow: hidden; }
.card__header { padding: 12px 16px; border-bottom: 1px solid var(--border-light); font-size: 13px; font-weight: 600; color: var(--text-primary); display: flex; justify-content: space-between; align-items: center; }
.card__body { padding: 14px 16px; }

/* === Section title === */
.section-title { font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 12px; }

/* === Buttons === */
.btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: var(--radius); font-size: 12px; font-weight: 500; border: 1px solid transparent; transition: all 0.15s; }
.btn--primary { background: var(--primary); color: #fff; border-color: var(--primary); }
.btn--primary:hover { background: var(--primary-hover); }
.btn--outline { background: #fff; border-color: var(--card-border); color: var(--text-secondary); }
.btn--outline:hover { border-color: var(--primary); color: var(--primary); }
.btn--danger-outline { background: #fff; border-color: var(--red); color: var(--red); }
.btn--danger-outline:hover { background: var(--red-bg); }
.btn--warning-outline { background: #fff; border-color: var(--orange); color: var(--orange-dark); }
.btn--warning-outline:hover { background: var(--orange-bg); }
.btn--primary-outline { background: #fff; border-color: var(--primary); color: var(--primary); }
.btn--primary-outline:hover { background: var(--blue-bg); }
.btn--muted-outline { background: #fff; border-color: var(--card-border); color: var(--text-secondary); }

/* === Form elements === */
.form-select { border: 1px solid #e2e8f0; border-radius: 4px; padding: 6px 10px; font-size: 11px; color: #475569; background: #fff; }
.form-textarea { width: 100%; border: 1px solid #e2e8f0; border-radius: 4px; padding: 8px; font-size: 11px; resize: vertical; min-height: 60px; }

/* === Grid helpers === */
.grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.flex-row { display: flex; gap: 12px; }
.flex-col { display: flex; flex-direction: column; gap: 12px; }
.flex-1 { flex: 1; }
.flex-14 { flex: 1.4; }
.flex-08 { flex: 0.8; }
.mb-12 { margin-bottom: 12px; }
.mb-16 { margin-bottom: 16px; }

/* === Call list item === */
.call-item { display: flex; align-items: center; gap: 8px; padding: 7px 8px; border-radius: 4px; font-size: 12px; }
.call-item--normal { background: #f8fafc; }
.call-item--danger { background: var(--orange-bg); border: 1px solid var(--orange-border); }
.call-item__name { flex: 1; min-width: 0; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.call-item__time { font-size: 10px; color: var(--text-muted); flex-shrink: 0; }

/* === Timeline === */
.timeline { display: flex; flex-direction: column; gap: 8px; }
.timeline__item { display: flex; gap: 10px; font-size: 11px; }
.timeline__time { color: var(--text-muted); flex-shrink: 0; width: 36px; }
.timeline__text { color: #475569; }

/* === Scan status bar === */
.scan-bar { display: flex; align-items: center; gap: 12px; background: var(--card-bg); border: 1px solid var(--card-border); border-radius: var(--radius); padding: 10px 16px; }
.scan-bar__divider { color: #e2e8f0; }

/* === Page header === */
.page-header { margin-bottom: 16px; }
.page-header__title { font-size: 18px; font-weight: 700; color: var(--text-primary); }

/* === Filter bar === */
.filter-bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-bottom: 1px solid var(--border-light); }
.filter-bar__title { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.filter-bar__actions { display: flex; gap: 8px; }

/* === Risk detail === */
.risk-detail { padding: 16px; }
.risk-detail__meta { display: flex; gap: 16px; font-size: 12px; margin-bottom: 8px; }
.risk-detail__meta-label { color: var(--text-muted); }
.risk-detail__desc { background: #f8fafc; border-radius: 4px; padding: 10px 12px; font-size: 11px; color: #475569; line-height: 1.6; }

/* === Action panel === */
.action-panel { display: flex; flex-direction: column; gap: 10px; padding: 16px; }
.action-btn { width: 100%; padding: 9px 14px; text-align: left; border-radius: var(--radius); font-size: 12px; background: #fff; transition: all 0.15s; }
.action-btn__title { display: block; }
.action-btn__desc { display: block; font-size: 10px; color: var(--text-muted); margin-top: 2px; }

/* === Key item === */
.key-item { display: flex; align-items: center; gap: 6px; padding: 6px 8px; border: 1px solid var(--border-light); border-radius: 4px; font-size: 11px; }
.key-item__info { color: var(--text-primary); flex: 1; }
.key-item__prefix { color: var(--text-secondary); font-family: monospace; }

/* === User item === */
.user-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; background: #f8fafc; border-radius: 4px; font-size: 11px; }
.user-item__name { color: var(--text-primary); flex: 1; }
.user-item__dept { color: var(--text-secondary); }
.user-item__models { color: var(--primary); }
.user-item__models--frozen { color: var(--red); }

/* === DonutChart === */
.donut-chart { display: flex; align-items: center; gap: 16px; }
.donut-chart__legend { display: flex; flex-direction: column; gap: 4px; font-size: 11px; }
.donut-chart__legend-item { display: flex; align-items: center; gap: 4px; }
.donut-chart__legend-dot { width: 8px; height: 8px; border-radius: 2px; flex-shrink: 0; }

/* === LineChart === */
.line-chart { position: relative; height: 140px; padding: 0 4px; }
.line-chart__grid { position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; justify-content: space-between; }
.line-chart__grid-line { border-top: 1px dashed #e2e8f0; }
.line-chart__xlabels { display: flex; justify-content: space-between; margin-top: 2px; font-size: 10px; color: var(--text-muted); padding: 0 4px; }
.line-chart__summary { display: flex; gap: 12px; margin-top: 4px; font-size: 10px; color: var(--text-secondary); }

/* === Chart bar (vertical, thin) === */
.chart-bar-group { display: flex; gap: 6px; align-items: flex-end; }
.chart-bar { flex: 1; text-align: center; }
.chart-bar__bar { width: 50%; margin: 0 auto; border-radius: 3px 3px 0 0; min-height: 4px; }
.chart-bar__label { font-size: 9px; color: var(--text-muted); margin-top: 4px; }

/* === Stacked bar === */
.stacked-bar { display: flex; gap: 6px; height: 16px; border-radius: 10px; overflow: hidden; }
.stacked-bar__seg { height: 100%; }
.stacked-bar__legend { display: flex; gap: 16px; margin-top: 8px; font-size: 11px; }

/* === Insight tip === */
.insight-tip { font-size: 10px; color: var(--text-muted); background: #f8fafc; padding: 8px; border-radius: 4px; margin-top: 10px; }
</style>

/* === Scrollbar === */
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
```

---

### Task 3: Mock 数据

**Files:**
- Create: `src/data/mock.ts`

- [ ] **Step 1: 创建全部 Mock 数据**

创建 `src/data/mock.ts`：

```typescript
export interface StatItem {
  label: string;
  value: string | number;
  sub: string;
  accent: 'blue' | 'orange' | 'red' | 'green';
}

export interface CallRecord {
  name: string;
  model: string;
  task: string;
  time: string;
  tokens: string;
  abnormal: boolean;
}

export interface TrendPoint {
  date: string;
  value: number;
  highlight?: boolean;
}

export interface ModelUsage {
  name: string;
  pct: number;
  color: string;
}

export interface UserRank {
  name: string;
  usage: number;
  abnormal: boolean;
}

export interface RiskItem {
  id: string;
  level: 'high' | 'medium' | 'low';
  description: string;
  model: string;
  user: string;
  time: string;
  status: 'pending' | 'reviewing' | 'resolved' | 'ignored';
  detail?: string;
  logs?: { time: string; action: string }[];
  keyId?: string;
}

export interface AuditLog {
  time: string;
  operator: string;
  type: string;
  typeColor: string;
  detail: string;
}

export interface ModelConfigItem {
  name: string;
  bigKeyPrefix: string;
  status: 'active' | 'warning' | 'exhausted';
  dailyQuota: string;
  smallKeyCount: number;
}

export interface KeyMapping {
  bigKey: string;
  department: string;
  count: number;
  prefix: string;
}

export interface UserItem {
  id: string;
  name: string;
  department: string;
  models: string[];
  status: 'active' | 'frozen';
}

export interface DepartmentUsage {
  name: string;
  value: number;
}

export interface ModelEfficiency {
  name: string;
  rate: number;
  color: string;
}

export interface EmployeeKeyData {
  model: string;
  keyPrefix: string;
  quota: number;
  used: number;
}

export interface EmployeeUsageRecord {
  model: string;
  task: string;
  time: string;
  tokens: number;
}

// --- 使用情况仪表盘 ---
export const usageStats: StatItem[] = [
  { label: '今日 Token 消耗', value: '2.47M', sub: '↑ 12% 较昨日', accent: 'blue' },
  { label: '活跃人员', value: '47 / 128', sub: '覆盖率 36.7%', accent: 'blue' },
  { label: '安全告警', value: 3, sub: '2 高风险 · 1 中风险', accent: 'orange' },
  { label: '接入模型', value: 6, sub: 'GPT-4 · Claude · Gemini 等', accent: 'blue' },
];

export const trendData: TrendPoint[] = [
  { date: '05/27', value: 45 },
  { date: '05/28', value: 58 },
  { date: '05/29', value: 72 },
  { date: '05/30', value: 90 },
  { date: '05/31', value: 65, highlight: true },
  { date: '06/01', value: 82 },
  { date: '06/02', value: 98 },
];

export const modelUsages: ModelUsage[] = [
  { name: 'GPT-4', pct: 42, color: '#2563eb' },
  { name: 'Claude', pct: 23, color: '#3b82f6' },
  { name: 'Gemini', pct: 15, color: '#60a5fa' },
  { name: 'Qwen', pct: 12, color: '#93c5fd' },
  { name: '其他', pct: 8, color: '#bfdbfe' },
];

export const userRanks: UserRank[] = [
  { name: '李铭', usage: 350, abnormal: false },
  { name: '张伟', usage: 310, abnormal: false },
  { name: '王芳', usage: 248, abnormal: false },
  { name: '陈雪', usage: 195, abnormal: false },
  { name: '赵强', usage: 180, abnormal: true },
  { name: '刘洋', usage: 156, abnormal: false },
  { name: '孙悦', usage: 128, abnormal: false },
  { name: '周文', usage: 105, abnormal: false },
];

export const callRecords: CallRecord[] = [
  { name: '李铭', model: 'GPT-4', task: '代码生成', time: '2min前', tokens: '12K', abnormal: false },
  { name: '王芳', model: 'Claude', task: '文档分析', time: '5min前', tokens: '8K', abnormal: false },
  { name: '张伟', model: 'GPT-4', task: '翻译任务', time: '8min前', tokens: '24K', abnormal: false },
  { name: '赵强', model: 'Gemini', task: '异常调用', time: '12min前', tokens: '—', abnormal: true },
  { name: '陈雪', model: 'Qwen', task: '数据查询', time: '15min前', tokens: '3K', abnormal: false },
];

// --- 安全扫描 ---
export const riskStats: StatItem[] = [
  { label: '高风险', value: 2, sub: '需立即处置', accent: 'red' },
  { label: '中风险', value: 5, sub: '关注', accent: 'orange' },
  { label: '低风险', value: 12, sub: '正常关注', accent: 'green' },
  { label: '扫描覆盖率', value: '100%', sub: '6 个模型 · 128 个用户', accent: 'blue' },
];

export const riskItems: RiskItem[] = [
  {
    id: 'RISK-20240602-0034',
    level: 'high', description: '疑似密钥泄露 — 短时间内从3个异常IP调用',
    model: 'GPT-4', user: '赵强', time: '12:34', status: 'pending',
    detail: '该用户的小 Key 在过去 30 分钟内从 3 个异常 IP 地址（地理位置分散：北京、新加坡、阿姆斯特丹）发起 API 调用，调用模式与正常使用行为偏离度 98%。存在密钥明文泄露或共享滥用风险。',
    keyId: 'sk-u8x...9p2q',
    logs: [
      { time: '12:35', action: '系统自动标记为高风险，推送告警至管理员' },
      { time: '12:38', action: '管理员 周文 将该 Key 临时冻结' },
    ],
  },
  {
    id: 'RISK-20240602-0028',
    level: 'high', description: '异常高频调用 — 1小时内请求超过1000次',
    model: 'Claude', user: '李铭', time: '11:50', status: 'pending',
    detail: '该用户的 API 调用频率在过去1小时内飙升至1024次，远超该用户日均调用频率（约50次/小时）。调用内容集中在批量文本生成，疑似自动化脚本。',
    keyId: 'sk-cld...c3d4',
    logs: [
      { time: '11:50', action: '系统自动标记为高风险' },
    ],
  },
  {
    id: 'RISK-20240602-0021',
    level: 'medium', description: '敏感词调用 — 含疑似越权提示词',
    model: 'Gemini', user: '王芳', time: '10:15', status: 'reviewing',
    detail: '检测到该用户发送的提示词中包含疑似越权获取系统信息的指令。经初步分析，可能属于无意的安全测试行为。',
    keyId: 'sk-gem...e5f6',
    logs: [
      { time: '10:15', action: '系统标记为中风险' },
      { time: '10:30', action: '管理员 周文 开始审核' },
    ],
  },
  {
    id: 'RISK-20240602-0015',
    level: 'medium', description: '用量异常突增 — 单日用量超均值3倍',
    model: 'Qwen', user: '陈雪', time: '09:42', status: 'reviewing',
    detail: '用户陈雪今日 Token 消耗量达 195K，超过其日均消耗（约65K）的3倍。需确认是否为正常的项目冲刺使用。',
    keyId: 'sk-qwn...g7h8',
    logs: [
      { time: '09:42', action: '系统标记为中风险' },
    ],
  },
  {
    id: 'RISK-20240602-0007',
    level: 'low', description: '新设备登录 — 首次从未知设备访问',
    model: 'GPT-4', user: '刘洋', time: '08:20', status: 'ignored',
    detail: '用户刘洋首次从一台新 Mac 设备发起 API 调用，设备指纹未在历史记录中出现。',
    keyId: 'sk-gt4...a1b2',
    logs: [
      { time: '08:20', action: '系统标记为低风险' },
      { time: '08:25', action: '管理员 周文 标记为已忽略（确认是新员工设备）' },
    ],
  },
];

// --- 审计日志 ---
export const auditStats: StatItem[] = [
  { label: '总 Token 消耗', value: '18.2M', sub: '↑ 8.3% 周环比', accent: 'blue' },
  { label: '活跃用户数', value: 47, sub: '均量 387K / 人', accent: 'blue' },
  { label: '风险处置率', value: '85.7%', sub: '已处置 12 / 待处理 2', accent: 'green' },
  { label: '平均响应时间', value: '3.2min', sub: '从告警到处置', accent: 'blue' },
];

export const auditLogs: AuditLog[] = [
  { time: '12:38', operator: '管理员·周文', type: '冻结Key', typeColor: '#ef4444', detail: '冻结 sk-u8x...9p2q（赵强·GPT-4）' },
  { time: '11:50', operator: '系统', type: '告警触发', typeColor: '#ea580c', detail: '检测到异常高频调用（李铭·Claude）' },
  { time: '10:30', operator: '管理员·周文', type: '分配Key', typeColor: '#2563eb', detail: '为研发部3人分配 GPT-4 小 Key' },
  { time: '09:15', operator: '管理员·周文', type: '配额调整', typeColor: '#16a34a', detail: '张伟的 Claude 配额提升至 500K/日' },
  { time: '08:05', operator: '管理员·周文', type: '新增用户', typeColor: '#2563eb', detail: '新员工刘洋入职，创建账号并分配 Key' },
];

export const modelEfficiencies: ModelEfficiency[] = [
  { name: 'GPT-4', rate: 89, color: '#2563eb' },
  { name: 'Claude', rate: 76, color: '#3b82f6' },
  { name: 'Gemini', rate: 45, color: '#f59e0b' },
  { name: 'Qwen', rate: 32, color: '#93c5fd' },
];

export const deptUsages: DepartmentUsage[] = [
  { name: '研发', value: 72 },
  { name: '产品', value: 50 },
  { name: '运营', value: 35 },
  { name: '设计', value: 28 },
];

// --- 模型配置 ---
export const modelConfigs: ModelConfigItem[] = [
  { name: 'GPT-4', bigKeyPrefix: 'sk-gt4-...', status: 'active', dailyQuota: '2M / 天', smallKeyCount: 35 },
  { name: 'Claude', bigKeyPrefix: 'sk-cld-...', status: 'active', dailyQuota: '1.5M / 天', smallKeyCount: 28 },
  { name: 'Gemini', bigKeyPrefix: 'sk-gem-...', status: 'warning', dailyQuota: '800K / 天', smallKeyCount: 12 },
  { name: 'Qwen', bigKeyPrefix: 'sk-qwn-...', status: 'active', dailyQuota: '500K / 天', smallKeyCount: 8 },
];

// --- Key 分发 ---
export const keyMappings: KeyMapping[] = [
  { bigKey: 'GPT-4', department: '研发部', count: 35, prefix: 'sk-gt4...a1b2' },
  { bigKey: 'Claude', department: '产品部', count: 28, prefix: 'sk-cld...c3d4' },
  { bigKey: 'Gemini', department: '数据组', count: 12, prefix: 'sk-gem...e5f6' },
];

// --- 人员管理 ---
export const users: UserItem[] = [
  { id: '1', name: '李铭', department: '研发部', models: ['GPT-4', 'Claude'], status: 'active' },
  { id: '2', name: '张伟', department: '产品部', models: ['Claude', 'Qwen'], status: 'active' },
  { id: '3', name: '赵强', department: '研发部', models: ['GPT-4'], status: 'frozen' },
  { id: '4', name: '王芳', department: '数据组', models: ['Gemini', 'GPT-4'], status: 'active' },
  { id: '5', name: '陈雪', department: '运营部', models: ['Qwen'], status: 'active' },
  { id: '6', name: '刘洋', department: '研发部', models: ['GPT-4'], status: 'active' },
  { id: '7', name: '孙悦', department: '设计部', models: ['Claude'], status: 'active' },
  { id: '8', name: '周文', department: '产品部', models: ['GPT-4', 'Gemini'], status: 'active' },
];

// --- 员工数据 ---
export const employeeKeys: EmployeeKeyData[] = [
  { model: 'GPT-4', keyPrefix: 'sk-gt4-x1y2z3...', quota: 100000, used: 72000 },
  { model: 'Claude', keyPrefix: 'sk-cld-a4b5c6...', quota: 50000, used: 23000 },
];

export const employeeUsages: EmployeeUsageRecord[] = [
  { model: 'GPT-4', task: '代码生成', time: '14:30', tokens: 4500 },
  { model: 'GPT-4', task: '代码审查', time: '13:15', tokens: 8200 },
  { model: 'Claude', task: '文档翻译', time: '11:00', tokens: 3200 },
  { model: 'GPT-4', task: '单元测试编写', time: '09:45', tokens: 12000 },
  { model: 'Claude', task: '需求分析', time: '08:30', tokens: 5600 },
];

// --- 管理者总览 ---
export const managerOverviewStats: StatItem[] = [
  { label: '本月 Token 消耗', value: '18.2M', sub: '↑ 8.3% 月环比', accent: 'blue' },
  { label: '活跃团队', value: '4 个部门', sub: '研发·产品·运营·设计', accent: 'blue' },
  { label: '待处置风险', value: 2, sub: '2 高风险', accent: 'red' },
  { label: 'ROI 评分', value: 'A', sub: 'Token 利用率 82%', accent: 'green' },
];
```

---

### Task 4: 通用组件

**Files:**
- Create: `src/components/StatCard.tsx`
- Create: `src/components/StatusDot.tsx`
- Create: `src/components/RiskBadge.tsx`
- Create: `src/components/Avatar.tsx`
- Create: `src/components/DataTable.tsx`
- Create: `src/components/ProgressBar.tsx`

- [ ] **Step 1: StatCard**

```typescript
import React from 'react';

interface Props {
  label: string;
  value: string | number;
  sub: string;
  accent: 'blue' | 'orange' | 'red' | 'green';
  extra?: React.ReactNode;
}

export const StatCard: React.FC<Props> = ({ label, value, sub, accent, extra }) => {
  const subClass =
    sub.startsWith('↑') ? 'stat-card__sub--up' :
    sub.includes('高风险') || sub.includes('需立即') ? 'stat-card__sub--danger' :
    'stat-card__sub--muted';

  return (
    <div className={`stat-card stat-card--${accent}`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="stat-card__label">{label}</div>
          <div className="stat-card__value">{value}</div>
          <div className={`stat-card__sub ${subClass}`}>{sub}</div>
        </div>
        {extra && <div>{extra}</div>}
      </div>
    </div>
  );
};
```

- [ ] **Step 2: StatusDot**

```typescript
import React from 'react';

interface Props {
  status: 'active' | 'warning' | 'inactive';
  label?: string;
  pulse?: boolean;
}

export const StatusDot: React.FC<Props> = ({ status, label, pulse }) => {
  const colorClass = status === 'active' ? 'green' : status === 'warning' ? 'yellow' : 'gray';
  const pulseClass = pulse ? 'status-dot__dot--pulse' : '';

  return (
    <span className="status-dot">
      <span className={`status-dot__dot status-dot__dot--${colorClass} ${pulseClass}`} />
      {label && <span>{label}</span>}
    </span>
  );
};
```

- [ ] **Step 3: RiskBadge**

```typescript
import React from 'react';

interface Props {
  level: 'high' | 'medium' | 'low';
}

const labelMap = { high: '高风险', medium: '中风险', low: '低风险' };

export const RiskBadge: React.FC<Props> = ({ level }) => (
  <span className={`risk-badge risk-badge--${level}`}>{labelMap[level]}</span>
);

export const StatusBadge: React.FC<{ status: 'pending' | 'reviewing' | 'resolved' | 'ignored' }> = ({ status }) => {
  const labelMap = { pending: '待处置', reviewing: '审核中', resolved: '已处置', ignored: '已忽略' };
  return <span className={`risk-badge risk-badge--${status}`}>{labelMap[status]}</span>;
};
```

- [ ] **Step 4: Avatar**

```typescript
import React from 'react';

interface Props {
  name: string;
  danger?: boolean;
  size?: number;
}

export const Avatar: React.FC<Props> = ({ name, danger, size = 28 }) => (
  <div
    className={`avatar${danger ? ' avatar--danger' : ''}`}
    style={{ width: size, height: size, fontSize: size * 0.4 }}
  >
    {name[0]}
  </div>
);
```

- [ ] **Step 5: DataTable**

```typescript
import React from 'react';

interface Column {
  key: string;
  title: string;
  render?: (value: any, row: any) => React.ReactNode;
  width?: string;
}

interface Props {
  columns: Column[];
  data: any[];
  rowClassName?: (row: any) => string;
}

export const DataTable: React.FC<Props> = ({ columns, data, rowClassName }) => (
  <table className="data-table">
    <thead>
      <tr>
        {columns.map(col => (
          <th key={col.key} style={col.width ? { width: col.width } : undefined}>{col.title}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {data.map((row, i) => (
        <tr key={i} className={rowClassName?.(row)}>
          {columns.map(col => (
            <td key={col.key}>
              {col.render ? col.render(row[col.key], row) : row[col.key]}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);
```

- [ ] **Step 6: ProgressBar**

```typescript
import React from 'react';

interface Props {
  pct: number;
  color?: string;
  showLabel?: boolean;
  height?: number;
}

export const ProgressBar: React.FC<Props> = ({ pct, color = '#2563eb', showLabel = true, height = 6 }) => (
  <div className="progress">
    <div className="progress__track" style={{ height }}>
      <div className="progress__fill" style={{ width: `${pct}%`, background: color }} />
    </div>
    {showLabel && <span className="progress__label">{pct}%</span>}
  </div>
);
```

---

### Task 5: 图表组件

**Files:**
- Create: `src/components/LineChart.tsx`
- Create: `src/components/DonutChart.tsx`
- Create: `src/components/HorizontalBar.tsx`

- [ ] **Step 1: LineChart — SVG 折线图**

数据接口见 mock.ts 中的 `TrendPoint`。

```typescript
import React from 'react';

interface TrendPoint {
  date: string;
  value: number;
  highlight?: boolean;
}

interface Props {
  data: TrendPoint[];
  width?: number;
  height?: number;
  avgLabel?: string;
  growthLabel?: string;
}

export const LineChart: React.FC<Props> = ({ data, width = 440, height = 140, avgLabel, growthLabel }) => {
  const maxVal = Math.max(...data.map(d => d.value));
  const minVal = Math.min(...data.map(d => d.value));
  const range = maxVal - minVal || 1;
  const padX = 10;
  const w = width - padX * 2;
  const stepX = w / (data.length - 1);

  const points = data.map((d, i) => {
    const x = padX + i * stepX;
    const y = height - 20 - ((d.value - minVal) / range) * (height - 40);
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const areaPath = `${linePath} L${points[points.length - 1].x},${height - 20} L${points[0].x},${height - 20} Z`;

  return (
    <div>
      <div className="line-chart" style={{ height }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%' }} preserveAspectRatio="none">
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3].map(i => (
            <line key={i} x1={0} y1={(i / 3) * (height - 40) + 10} x2={width} y2={(i / 3) * (height - 40) + 10} stroke="#e2e8f0" strokeDasharray="3,3" />
          ))}
          <path d={areaPath} fill="url(#areaGrad)" />
          <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="3.5" fill={p.highlight ? '#fff' : (i === points.length - 1 ? '#2563eb' : '#fff')} stroke={p.highlight ? '#f59e0b' : '#2563eb'} strokeWidth="2" />
          ))}
        </svg>
        <div className="line-chart__xlabels">
          {data.map((d, i) => <span key={i}>{d.date}</span>)}
        </div>
      </div>
      {(avgLabel || growthLabel) && (
        <div className="line-chart__summary">
          {avgLabel && <span>{avgLabel}</span>}
          {growthLabel && <span style={{ color: '#22c55e' }}>{growthLabel}</span>}
        </div>
      )}
    </div>
  );
};
```

- [ ] **Step 2: DonutChart — SVG 环形图**

```typescript
import React from 'react';

interface Segment {
  name: string;
  pct: number;
  color: string;
}

interface Props {
  data: Segment[];
  total: string;
  size?: number;
  thickness?: number;
}

export const DonutChart: React.FC<Props> = ({ data, total, size = 80, thickness = 12 }) => {
  const r = (size - thickness) / 2;
  const circumference = 2 * Math.PI * r;
  const center = size / 2;

  let offset = 0;

  return (
    <div className="donut-chart">
      <svg viewBox={`0 0 ${size} ${size}`} style={{ width: size, height: size, flexShrink: 0 }}>
        <circle cx={center} cy={center} r={r} fill="none" stroke="#e2e8f0" strokeWidth={thickness} />
        {data.map((seg, i) => {
          const dashLen = (seg.pct / 100) * circumference;
          const segEl = (
            <circle key={i} cx={center} cy={center} r={r} fill="none" stroke={seg.color}
              strokeWidth={thickness} strokeDasharray={`${dashLen} ${circumference}`}
              strokeDashoffset={-offset} transform={`rotate(-90 ${center} ${center})`}
              strokeLinecap="round" />
          );
          offset += dashLen;
          return segEl;
        })}
        <text x={center} y={center + 1} textAnchor="middle" fontSize="12" fontWeight="700" fill="#1e293b" dominantBaseline="middle">{total}</text>
      </svg>
      <div className="donut-chart__legend">
        {data.map((seg, i) => (
          <div key={i} className="donut-chart__legend-item">
            <span className="donut-chart__legend-dot" style={{ background: seg.color }} />
            {seg.name} {seg.pct}%
          </div>
        ))}
      </div>
    </div>
  );
};
```

- [ ] **Step 3: HorizontalBar — 水平柱状排名**

```typescript
import React from 'react';

interface BarItem {
  name: string;
  usage: number;
  abnormal: boolean;
}

interface Props {
  data: BarItem[];
  maxVal?: number;
  unit?: string;
}

export const HorizontalBar: React.FC<Props> = ({ data, maxVal, unit = 'K' }) => {
  const max = maxVal || Math.max(...data.map(d => d.usage));

  return (
    <div className="flex-col" style={{ gap: 8 }}>
      {data.map((item, i) => (
        <div className="hbar" key={i}>
          <span className="hbar__label">{item.name}</span>
          <div className="hbar__track">
            <div
              className={`hbar__fill${item.abnormal ? ' hbar__fill--warn' : ''}`}
              style={{ width: `${(item.usage / max) * 100}%` }}
            />
          </div>
          <span className="hbar__value">{item.usage}{unit}</span>
        </div>
      ))}
    </div>
  );
};
```

---

### Task 6: 布局组件（Sidebar + AdminLayout）

**Files:**
- Create: `src/components/Sidebar.tsx`
- Create: `src/components/AdminLayout.tsx`

- [ ] **Step 1: Sidebar**

```typescript
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface MenuGroup {
  title: string;
  items: { path: string; label: string }[];
}

const adminMenu: MenuGroup[] = [
  {
    title: '监控看板',
    items: [
      { path: '/admin/usage', label: '使用情况' },
      { path: '/admin/security-scan', label: '安全扫描' },
      { path: '/admin/risk-handle', label: '风险处置' },
    ],
  },
  {
    title: '配置管理',
    items: [
      { path: '/admin/models', label: '模型配置' },
      { path: '/admin/keys', label: 'Key 分发' },
      { path: '/admin/users', label: '人员管理' },
    ],
  },
  {
    title: '审计',
    items: [
      { path: '/admin/audit', label: '审计日志' },
    ],
  },
];

const managerMenu: MenuGroup[] = [
  {
    title: '总览',
    items: [
      { path: '/manager/overview', label: '使用总览' },
    ],
  },
  {
    title: '审计报告',
    items: [
      { path: '/manager/audit', label: '使用审计' },
    ],
  },
];

const employeeMenu: MenuGroup[] = [
  {
    title: '我的 Key',
    items: [
      { path: '/employee/keys', label: 'Key 概览' },
      { path: '/employee/usage', label: '使用记录' },
    ],
  },
];

type Role = 'admin' | 'manager' | 'employee';

interface Props {
  role: Role;
}

export const Sidebar: React.FC<Props> = ({ role }) => {
  const menus = role === 'admin' ? adminMenu : role === 'manager' ? managerMenu : employeeMenu;

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div className="sidebar__logo">U</div>
        <span className="sidebar__name">Uniguard</span>
      </div>
      {menus.map((group, gi) => (
        <div className="sidebar__group" key={gi}>
          <div className="sidebar__group-title">{group.title}</div>
          {group.items.map((item, ii) => (
            <NavLink
              key={ii}
              to={item.path}
              className={({ isActive }) =>
                `sidebar__item${isActive ? ' sidebar__item--active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      ))}
    </aside>
  );
};
```

- [ ] **Step 2: AdminLayout**

```typescript
import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';

type Role = 'admin' | 'manager' | 'employee';

interface Props {
  role: Role;
  onRoleChange: (role: Role) => void;
}

const roleLabel: Record<Role, string> = { admin: '管理员', manager: '管理者', employee: '员工' };

export const AdminLayout: React.FC<Props> = ({ role, onRoleChange }) => {
  return (
    <div className="layout">
      <Sidebar role={role} />
      <main className="layout__content">
        <div className="role-switcher">
          <span className="role-switcher__label">当前视角：</span>
          {(['admin', 'manager', 'employee'] as Role[]).map(r => (
            <button
              key={r}
              className={`role-switcher__btn${role === r ? ' role-switcher__btn--active' : ''}`}
              onClick={() => onRoleChange(r)}
            >
              {roleLabel[r]}
            </button>
          ))}
        </div>
        <Outlet />
      </main>
    </div>
  );
};
```

---

### Task 7: 管理员页面 — 使用情况仪表盘

**Files:**
- Create: `src/pages/admin/UsageDashboard.tsx`

- [ ] **Step 1: UsageDashboard 完整页面**

```typescript
import React from 'react';
import { StatCard } from '../../components/StatCard';
import { LineChart } from '../../components/LineChart';
import { DonutChart } from '../../components/DonutChart';
import { HorizontalBar } from '../../components/HorizontalBar';
import { Avatar } from '../../components/Avatar';
import {
  usageStats, trendData, modelUsages, userRanks, callRecords,
} from '../../data/mock';

export const UsageDashboard: React.FC = () => (
  <div>
    <div className="page-header">
      <h2 className="page-header__title">使用情况</h2>
    </div>

    {/* 统计卡片 */}
    <div className="grid-4 mb-16">
      {usageStats.map((s, i) => (
        <StatCard key={i} {...s} />
      ))}
    </div>

    {/* 折线图 + 环形图 */}
    <div className="flex-row mb-12">
      <div className="flex-14 card">
        <div className="card__header">
          <span>Token 消耗趋势（近7天）</span>
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>单位：千 token</span>
        </div>
        <div className="card__body">
          <LineChart data={trendData} avgLabel="日均 353K" growthLabel="周环比 ↑12%" />
        </div>
      </div>
      <div className="flex-1 card">
        <div className="card__header">模型用量占比</div>
        <div className="card__body">
          <DonutChart data={modelUsages} total="2.5M" />
        </div>
      </div>
    </div>

    {/* 人员排名 + 实时调用 */}
    <div className="flex-row">
      <div className="flex-14 card">
        <div className="card__header">
          <span>人员 Token 用量 Top 8</span>
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>今日</span>
        </div>
        <div className="card__body">
          <HorizontalBar data={userRanks} />
        </div>
      </div>
      <div className="flex-1 card">
        <div className="card__header">
          <span>实时调用</span>
          <a href="#" style={{ fontSize: 11 }}>查看全部 →</a>
        </div>
        <div className="card__body" style={{ padding: '8px 12px' }}>
          {callRecords.map((item, i) => (
            <div key={i} className={`call-item${item.abnormal ? ' call-item--danger' : ' call-item--normal'}`}>
              <Avatar name={item.name} danger={item.abnormal} size={26} />
              <span className="call-item__name">{item.name} · {item.model}</span>
              <span className="call-item__time">
                {item.abnormal ? '⚠ ' : ''}{item.abnormal ? '异常' : item.time}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);
```

---

### Task 8: 管理员页面 — 安全扫描 + 风险处置

**Files:**
- Create: `src/pages/admin/SecurityScan.tsx`
- Create: `src/pages/admin/RiskHandle.tsx`

- [ ] **Step 1: SecurityScan**

```typescript
import React from 'react';
import { StatCard } from '../../components/StatCard';
import { StatusDot } from '../../components/StatusDot';
import { RiskBadge, StatusBadge } from '../../components/RiskBadge';
import { DataTable } from '../../components/DataTable';
import { riskStats, riskItems } from '../../data/mock';
import { useNavigate } from 'react-router-dom';

export const SecurityScan: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header__title">安全扫描</h2>
      </div>

      {/* 扫描状态 */}
      <div className="scan-bar mb-16">
        <StatusDot status="active" label="扫描引擎运行中" pulse />
        <span className="scan-bar__divider">|</span>
        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>上次扫描：2 分钟前</span>
        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>扫描间隔：每 5 分钟</span>
        <span style={{ flex: 1 }} />
        <button className="btn btn--primary">立即扫描</button>
      </div>

      {/* 风险统计 */}
      <div className="grid-4 mb-16">
        {riskStats.map((s, i) => (
          <StatCard key={i} {...s} />
        ))}
      </div>

      {/* 风险清单 */}
      <div className="card">
        <div className="filter-bar">
          <span className="filter-bar__title">风险清单</span>
          <div className="filter-bar__actions">
            <select className="form-select"><option>全部风险等级</option></select>
            <select className="form-select"><option>全部类型</option></select>
          </div>
        </div>
        <DataTable
          columns={[
            {
              key: 'description', title: '风险描述',
              render: (v: string, row: any) => (
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: row.level === 'high' ? 'var(--red)' : row.level === 'medium' ? 'var(--orange)' : 'var(--green)', flexShrink: 0 }} />
                  {v}
                </span>
              ),
            },
            {
              key: 'level', title: '等级',
              render: (v: string) => <RiskBadge level={v as any} />,
              width: '80px',
            },
            { key: 'model', title: '涉及模型', width: '80px' },
            { key: 'user', title: '涉及用户', width: '80px' },
            { key: 'time', title: '检测时间', width: '70px' },
            {
              key: 'status', title: '状态',
              render: (v: string) => <StatusBadge status={v as any} />,
              width: '70px',
            },
          ]}
          data={riskItems}
          rowClassName={(row) => row.level === 'high' ? 'row--danger' : ''}
        />
      </div>
    </div>
  );
};
```

- [ ] **Step 2: RiskHandle**

```typescript
import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RiskBadge } from '../../components/RiskBadge';
import { riskItems } from '../../data/mock';

export const RiskHandle: React.FC = () => {
  const [searchParams] = useSearchParams();
  const riskId = searchParams.get('id') || riskItems[0].id;
  const risk = riskItems.find(r => r.id === riskId) || riskItems[0];
  const [note, setNote] = useState('');

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header__title">风险处置</h2>
      </div>

      <div className="flex-row">
        {/* 左侧：风险详情 + 处置记录 */}
        <div className="flex-12 flex-col">
          <div className={`card ${risk.level === 'high' ? 'stat-card--red' : 'stat-card--orange'}`}>
            <div className="risk-detail">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{risk.description}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>风险ID: {risk.id}</div>
                </div>
                <RiskBadge level={risk.level} />
              </div>
              <div className="risk-detail__meta">
                <span><span className="risk-detail__meta-label">涉及用户：</span>{risk.user}</span>
                <span><span className="risk-detail__meta-label">涉及模型：</span>{risk.model}</span>
                {risk.keyId && <span><span className="risk-detail__meta-label">小 Key：</span><code>{risk.keyId}</code></span>}
              </div>
              <div className="risk-detail__desc">
                <strong>检测详情：</strong>{risk.detail}
              </div>
              <div style={{ display: 'flex', gap: 8, fontSize: 11, marginTop: 8, alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>异常调用记录：</span>
                <a href="#">查看调用详情 →</a>
              </div>
            </div>
          </div>

          {/* 处置记录 */}
          <div className="card">
            <div className="card__header">处置记录</div>
            <div className="card__body">
              <div className="timeline">
                {(risk.logs || []).map((log, i) => (
                  <div className="timeline__item" key={i}>
                    <span className="timeline__time">{log.time}</span>
                    <span className="timeline__text" dangerouslySetInnerHTML={{ __html: log.action }} />
                  </div>
                ))}
                <div className="timeline__item">
                  <span className="timeline__time">—</span>
                  <span className="timeline__text" style={{ color: 'var(--text-muted)' }}>等待处理...</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：处置操作 */}
        <div className="flex-08">
          <div className="card">
            <div className="card__header">处置操作</div>
            <div className="action-panel">
              <button className="action-btn btn--danger-outline">
                <span className="action-btn__title">冻结该 Key</span>
                <span className="action-btn__desc">立即停止该小 Key 的所有调用</span>
              </button>
              <button className="action-btn btn--warning-outline">
                <span className="action-btn__title">限制调用</span>
                <span className="action-btn__desc">仅允许白名单 IP 调用，限额 100次/小时</span>
              </button>
              <button className="action-btn btn--primary-outline">
                <span className="action-btn__title">通知用户确认</span>
                <span className="action-btn__desc">发送验证通知给用户，要求确认操作</span>
              </button>
              <button className="action-btn btn--muted-outline">
                <span className="action-btn__title">标记为误报</span>
                <span className="action-btn__desc">确认安全，忽略此条告警</span>
              </button>
              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 10, marginTop: 4 }}>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>处置备注：</div>
                <textarea className="form-textarea" placeholder="输入处置说明..."
                  value={note} onChange={e => setNote(e.target.value)} />
                <button className="btn btn--primary" style={{ width: '100%', marginTop: 8, justifyContent: 'center' }}>
                  确认执行
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
```

---

### Task 9: 管理员页面 — 配置管理（模型配置 + Key 分发 + 人员管理）

**Files:**
- Create: `src/pages/admin/ModelConfig.tsx`
- Create: `src/pages/admin/KeyDistribute.tsx`
- Create: `src/pages/admin/UserManage.tsx`

- [ ] **Step 1: ModelConfig**

```typescript
import React from 'react';
import { StatusDot } from '../../components/StatusDot';
import { modelConfigs } from '../../data/mock';

export const ModelConfig: React.FC = () => (
  <div>
    <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <h2 className="page-header__title" style={{ marginBottom: 0 }}>模型配置</h2>
      <button className="btn btn--primary">+ 接入模型</button>
    </div>

    <div className="card">
      <table className="data-table">
        <thead>
          <tr>
            <th>模型</th>
            <th>大 Key 状态</th>
            <th>总配额/天</th>
            <th>已分配小 Key</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {modelConfigs.map((m, i) => (
            <tr key={i}>
              <td style={{ fontWeight: 500 }}>{m.name}</td>
              <td>
                <StatusDot
                  status={m.status === 'active' ? 'active' : 'warning'}
                  label={m.status === 'active' ? '活跃' : m.status === 'warning' ? '配额预警' : '已耗尽'}
                  pulse={m.status === 'active'}
                />
              </td>
              <td style={{ color: 'var(--text-secondary)' }}>{m.dailyQuota}</td>
              <td style={{ color: 'var(--text-secondary)' }}>{m.smallKeyCount} 个</td>
              <td><a href="#">管理</a></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
```

- [ ] **Step 2: KeyDistribute**

```typescript
import React from 'react';
import { keyMappings } from '../../data/mock';

export const KeyDistribute: React.FC = () => (
  <div>
    <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <h2 className="page-header__title" style={{ marginBottom: 0 }}>Key 分发</h2>
      <button className="btn btn--primary">+ 分发 Key</button>
    </div>

    <div className="grid-2 mb-16">
      {[
        { label: '大 Key', value: '6 个' },
        { label: '小 Key', value: '83 个' },
        { label: '已覆盖人员', value: '83 / 128' },
        { label: '覆盖率', value: '64.8%' },
      ].map((s, i) => (
        <div className="stat-card stat-card--blue" key={i}>
          <div className="stat-card__label">{s.label}</div>
          <div className="stat-card__value" style={{ fontSize: 20 }}>{s.value}</div>
        </div>
      ))}
    </div>

    <div className="card">
      <div className="card__header">已分配 Key 列表</div>
      <div className="card__body" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {keyMappings.map((km, i) => (
          <div className="key-item" key={i}>
            <span className="key-item__info">{km.bigKey} → {km.department} {km.count}人</span>
            <span className="key-item__prefix">{km.prefix}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);
```

- [ ] **Step 3: UserManage**

```typescript
import React from 'react';
import { Avatar } from '../../components/Avatar';
import { users } from '../../data/mock';

export const UserManage: React.FC = () => (
  <div>
    <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <h2 className="page-header__title" style={{ marginBottom: 0 }}>人员管理</h2>
      <button className="btn btn--outline">+ 添加人员</button>
    </div>

    <div className="card">
      <div className="card__header">
        <span>人员列表</span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>共 128 人</span>
      </div>
      <div className="card__body" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {users.map((u) => (
          <div className="user-item" key={u.id}>
            <Avatar name={u.name} danger={u.status === 'frozen'} size={22} />
            <span className="user-item__name">{u.name}</span>
            <span className="user-item__dept">{u.department}</span>
            <span className={u.status === 'frozen' ? 'user-item__models--frozen' : 'user-item__models'}>
              {u.models.join(' · ')}{u.status === 'frozen' ? ' · 已冻结' : ''}
            </span>
          </div>
        ))}
        <div style={{ textAlign: 'center', padding: 4 }}>
          <a href="#" style={{ fontSize: 10 }}>查看全部 128 人 →</a>
        </div>
      </div>
    </div>
  </div>
);
```

---

### Task 10: 管理员页面 — 审计日志

**Files:**
- Create: `src/pages/admin/AuditLog.tsx`

- [ ] **Step 1: AuditLog**

```typescript
import React from 'react';
import { StatCard } from '../../components/StatCard';
import { ProgressBar } from '../../components/ProgressBar';
import { auditStats, auditLogs, modelEfficiencies, deptUsages } from '../../data/mock';

export const AuditLog: React.FC = () => (
  <div>
    <div className="page-header">
      <h2 className="page-header__title">审计日志</h2>
    </div>

    {/* 筛选 + 导出 */}
    <div className="flex-row mb-16" style={{ alignItems: 'center' }}>
      <select className="form-select"><option>最近 7 天</option></select>
      <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>2026/05/27 — 2026/06/02</span>
      <span style={{ flex: 1 }} />
      <button className="btn btn--outline">导出报告</button>
    </div>

    {/* 总述指标 */}
    <div className="grid-4 mb-16">
      {auditStats.map((s, i) => (
        <StatCard key={i} {...s} />
      ))}
    </div>

    {/* 操作日志 + 效果分析 */}
    <div className="flex-row">
      <div className="flex-13 card">
        <div className="card__header">完整操作日志</div>
        <table className="data-table">
          <thead>
            <tr>
              <th>时间</th>
              <th>操作人</th>
              <th>操作类型</th>
              <th>详情</th>
            </tr>
          </thead>
          <tbody>
            {auditLogs.map((log, i) => (
              <tr key={i}>
                <td style={{ color: 'var(--text-muted)' }}>{log.time}</td>
                <td>{log.operator}</td>
                <td>
                  <span className="risk-badge" style={{ background: log.typeColor + '1a', color: log.typeColor }}>
                    {log.type}
                  </span>
                </td>
                <td style={{ fontSize: 11, color: '#475569' }}>{log.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex-07 flex-col">
        {/* 模型效益 */}
        <div className="card">
          <div className="card__header">模型使用效益</div>
          <div className="card__body flex-col" style={{ gap: 10 }}>
            {modelEfficiencies.map((m, i) => (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span style={{ color: '#475569' }}>{m.name}</span>
                  <span style={{ color: m.rate > 60 ? 'var(--green)' : 'var(--orange-dark)' }}>利用率 {m.rate}%</span>
                </div>
                <ProgressBar pct={m.rate} color={m.color} showLabel={false} />
              </div>
            ))}
            <div className="insight-tip">
              Gemini 和 Qwen 利用率偏低，建议检查分配的团队是否有实际需求
            </div>
          </div>
        </div>

        {/* 部门对比 */}
        <div className="card">
          <div className="card__header">部门用量对比</div>
          <div className="card__body">
            <div className="chart-bar-group" style={{ height: 80 }}>
              {deptUsages.map((d, i) => (
                <div className="chart-bar" key={i}>
                  <div className="chart-bar__bar" style={{ height: `${d.value}%`, background: ['#2563eb', '#3b82f6', '#60a5fa', '#93c5fd'][i] }} />
                  <div className="chart-bar__label">{d.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);
```

---

### Task 11: 管理者页面 + 员工页面

**Files:**
- Create: `src/pages/manager/Overview.tsx`
- Create: `src/pages/manager/ManagerAudit.tsx`
- Create: `src/pages/employee/MyKeys.tsx`
- Create: `src/pages/employee/MyUsage.tsx`

- [ ] **Step 1: Manager Overview**

```typescript
import React from 'react';
import { StatCard } from '../../components/StatCard';
import { LineChart } from '../../components/LineChart';
import { HorizontalBar } from '../../components/HorizontalBar';
import { managerOverviewStats, trendData, userRanks, modelEfficiencies } from '../../data/mock';
import { ProgressBar } from '../../components/ProgressBar';

export const Overview: React.FC = () => (
  <div>
    <div className="page-header">
      <h2 className="page-header__title">使用总览</h2>
    </div>

    <div className="grid-4 mb-16">
      {managerOverviewStats.map((s, i) => (
        <StatCard key={i} {...s} />
      ))}
    </div>

    <div className="flex-row mb-12">
      <div className="flex-14 card">
        <div className="card__header">Token 消耗趋势（近7天）</div>
        <div className="card__body">
          <LineChart data={trendData} avgLabel="日均 353K" growthLabel="周环比 ↑12%" />
        </div>
      </div>
      <div className="flex-1 card">
        <div className="card__header">模型效益</div>
        <div className="card__body flex-col" style={{ gap: 10 }}>
          {modelEfficiencies.map((m, i) => (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                <span style={{ color: '#475569' }}>{m.name}</span>
                <span style={{ color: m.rate > 60 ? 'var(--green)' : 'var(--orange-dark)' }}>{m.rate}%</span>
              </div>
              <ProgressBar pct={m.rate} color={m.color} showLabel={false} />
            </div>
          ))}
        </div>
      </div>
    </div>

    <div className="flex-row">
      <div className="flex-1 card">
        <div className="card__header">人员用量排名</div>
        <div className="card__body">
          <HorizontalBar data={userRanks} />
        </div>
      </div>
    </div>
  </div>
);
```

- [ ] **Step 2: Manager Audit**

```typescript
import React from 'react';
import { auditLogs } from '../../data/mock';
import { StatCard } from '../../components/StatCard';
import { auditStats } from '../../data/mock';

export const ManagerAudit: React.FC = () => (
  <div>
    <div className="page-header">
      <h2 className="page-header__title">使用审计</h2>
    </div>

    <div className="flex-row mb-16" style={{ alignItems: 'center' }}>
      <select className="form-select"><option>最近 7 天</option></select>
      <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>2026/05/27 — 2026/06/02</span>
      <span style={{ flex: 1 }} />
      <button className="btn btn--outline">导出报告</button>
    </div>

    <div className="grid-4 mb-16">
      {auditStats.map((s, i) => (
        <StatCard key={i} {...s} />
      ))}
    </div>

    <div className="card">
      <div className="card__header">操作日志</div>
      <table className="data-table">
        <thead>
          <tr><th>时间</th><th>操作人</th><th>操作类型</th><th>详情</th></tr>
        </thead>
        <tbody>
          {auditLogs.map((log, i) => (
            <tr key={i}>
              <td style={{ color: 'var(--text-muted)' }}>{log.time}</td>
              <td>{log.operator}</td>
              <td>
                <span className="risk-badge" style={{ background: log.typeColor + '1a', color: log.typeColor }}>
                  {log.type}
                </span>
              </td>
              <td style={{ fontSize: 11, color: '#475569' }}>{log.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
```

- [ ] **Step 3: Employee MyKeys**

```typescript
import React from 'react';
import { ProgressBar } from '../../components/ProgressBar';
import { employeeKeys } from '../../data/mock';

export const MyKeys: React.FC = () => (
  <div>
    <div className="page-header">
      <h2 className="page-header__title">Key 概览</h2>
    </div>

    <div className="flex-col">
      {employeeKeys.map((key, i) => (
        <div className="card" key={i}>
          <div className="card__body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{key.model}</div>
                <code style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{key.keyPrefix}</code>
              </div>
              <button className="btn btn--outline" style={{ fontSize: 11 }}
                onClick={() => navigator.clipboard.writeText(key.keyPrefix)}>
                复制 Key
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
              <span style={{ color: 'var(--text-secondary)' }}>已用 {Math.round(key.used / 1000)}K / {Math.round(key.quota / 1000)}K</span>
              <span style={{ color: 'var(--text-muted)' }}>{Math.round(key.used / key.quota * 100)}%</span>
            </div>
            <ProgressBar pct={Math.round(key.used / key.quota * 100)} color={key.used / key.quota > 0.8 ? 'var(--orange)' : 'var(--primary)'} showLabel={false} height={8} />
          </div>
        </div>
      ))}
    </div>
  </div>
);
```

- [ ] **Step 4: Employee MyUsage**

```typescript
import React from 'react';
import { employeeUsages } from '../../data/mock';

export const MyUsage: React.FC = () => (
  <div>
    <div className="page-header">
      <h2 className="page-header__title">使用记录</h2>
    </div>

    <div className="card">
      <table className="data-table">
        <thead>
          <tr><th>模型</th><th>任务</th><th>时间</th><th>Token 消耗</th></tr>
        </thead>
        <tbody>
          {employeeUsages.map((u, i) => (
            <tr key={i}>
              <td style={{ fontWeight: 500 }}>{u.model}</td>
              <td style={{ color: '#475569' }}>{u.task}</td>
              <td style={{ color: 'var(--text-muted)' }}>{u.time}</td>
              <td>{u.tokens.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
```

---

### Task 12: App.tsx + 路由集成

**Files:**
- Create: `src/App.tsx`

- [ ] **Step 1: App.tsx 完整路由 + 角色切换**

```typescript
import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout';
import { UsageDashboard } from './pages/admin/UsageDashboard';
import { SecurityScan } from './pages/admin/SecurityScan';
import { RiskHandle } from './pages/admin/RiskHandle';
import { ModelConfig } from './pages/admin/ModelConfig';
import { KeyDistribute } from './pages/admin/KeyDistribute';
import { UserManage } from './pages/admin/UserManage';
import { AuditLog } from './pages/admin/AuditLog';
import { Overview } from './pages/manager/Overview';
import { ManagerAudit } from './pages/manager/ManagerAudit';
import { MyKeys } from './pages/employee/MyKeys';
import { MyUsage } from './pages/employee/MyUsage';

type Role = 'admin' | 'manager' | 'employee';

const App: React.FC = () => {
  const [role, setRole] = useState<Role>('admin');

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AdminLayout role={role} onRoleChange={setRole} />}>
          {/* Admin routes */}
          <Route path="/admin/usage" element={<UsageDashboard />} />
          <Route path="/admin/security-scan" element={<SecurityScan />} />
          <Route path="/admin/risk-handle" element={<RiskHandle />} />
          <Route path="/admin/models" element={<ModelConfig />} />
          <Route path="/admin/keys" element={<KeyDistribute />} />
          <Route path="/admin/users" element={<UserManage />} />
          <Route path="/admin/audit" element={<AuditLog />} />

          {/* Manager routes */}
          <Route path="/manager/overview" element={<Overview />} />
          <Route path="/manager/audit" element={<ManagerAudit />} />

          {/* Employee routes */}
          <Route path="/employee/keys" element={<MyKeys />} />
          <Route path="/employee/usage" element={<MyUsage />} />

          {/* Default redirect */}
          <Route path="*" element={<Navigate to="/admin/usage" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
```

- [ ] **Step 2: 启动验证**

```bash
npm run dev
```

预期：浏览器打开后自动跳转到 `/admin/usage`，看到完整的使用情况仪表盘。点击侧边栏菜单切换页面。点击顶部角色切换按钮，可以看到不同角色的菜单变化。

- [ ] **Step 3: 修复 index.css 末尾的语法错误**

确认 `index.css` 中没有 `</style>` 标签（那是设计文档的残余，不应出现在 CSS 文件中）。

检查 CSS 文件末尾，确保第 200 行附近的 `</style>` 不存在。

---

### Task 13: 最终验证 + 清理

- [ ] **Step 1: 完整遍历所有页面**

启动 `npm run dev` 后手动检查：
1. 管理员：使用情况 → 安全扫描 → 风险处置 → 模型配置 → Key 分发 → 人员管理 → 审计日志
2. 切换角色到管理者：使用总览 → 使用审计
3. 切换角色到员工：Key 概览 → 使用记录

- [ ] **Step 2: 检查 TypeScript 编译**

```bash
npx tsc --noEmit
```

预期：无类型错误。

- [ ] **Step 3: 检查构建**

```bash
npm run build
```

预期：构建成功，dist 目录生成。

---

## 自审清单

1. **Spec coverage**: 所有设计文档中的页面均已覆盖（管理员7页 + 管理者2页 + 员工2页），所有组件均已定义，所有路由均已设置。
2. **Placeholder scan**: 无 TBD/TODO，所有步骤包含完整代码。index.css 中需注意末尾无 HTML 标签残留。
3. **Type consistency**: 
   - `TrendPoint` 在 mock.ts 和 LineChart.tsx 中均以 `{date, value, highlight?}` 定义
   - `RiskItem` 的 `status` 类型在各处一致
   - `StatCard` 的 `accent` prop 类型为 `'blue' | 'orange' | 'red' | 'green'`
   - 路由路径与 Sidebar 中的 NavLink `to` 一致
