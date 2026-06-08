# Uniguard 前端原型设计文档

**日期**: 2026-06-02  
**状态**: 设计阶段  
**技术栈**: React + Vite + TypeScript

---

## 1. 产品概述

Uniguard 是一个企业级 AI 模型 API Key 管理与安全监控平台。

**核心业务模型**：企业采购各模型 Token 套餐，获得 API Key（大 Key），通过本平台将 Token 分发给员工（小 Key），大 Key 和小 Key 之间建立映射关系，实现统一管理、用量监控和安全扫描。

**产品定位**：管理 + 监测类安全管理工具，白色底色 + 深蓝色点缀。

---

## 2. 用户角色

### 2.1 管理员（Admin）
- 完整操作权限
- 管理用户、配置模型、分发 Key、监控使用、处置风险、查看审计

### 2.2 管理者（Leader/决策者）
- 只读权限，偏重"看得见、看得懂"
- 查看使用总览、安全态势、效果分析、审计报告
- 不执行具体操作

### 2.3 员工（User）
- 仅查看自己的 Key 概览和使用记录
- 简单直接的界面，无操作权限

---

## 3. 导航架构

### 3.1 整体布局
经典侧边栏布局：左侧深蓝色固定侧边栏（#1a2744），右侧白色内容区，不同角色看到不同菜单。

### 3.2 管理员菜单
```
📊 监控看板
  ├── 使用情况
  ├── 安全扫描
  └── 风险处置
⚙️ 配置管理
  ├── 模型配置
  ├── Key 分发
  └── 人员管理
📋 审计
  └── 审计日志
```

### 3.3 管理者菜单
```
📊 总览
  └── 使用总览
📋 审计报告
  ├── 使用审计
  ├── 安全态势
  └── 效果分析
```

### 3.4 员工菜单
```
🔑 我的 Key
  ├── Key 概览
  └── 使用记录
📊 我的用量
  ├── 用量统计
  └── 配额查看
```

---

## 4. 视觉设计系统

### 4.1 色彩体系

| 用途 | 色值 | 说明 |
|---|---|---|
| 侧边栏背景 | #1a2744 | 深蓝，固定侧边栏 |
| 页面背景 | #f8fafc | 浅灰，内容区底色 |
| 卡片背景 | #ffffff | 白色 |
| 卡片边框 | #e8ecf1 | 浅灰边框 |
| 主蓝色 | #2563eb | 按钮、链接、图表主色 |
| 深色文字 | #1e293b | 标题、重要数据 |
| 次要文字 | #64748b | 标签、辅助信息 |
| 浅文字 | #94a3b8 | 时间戳、占位符 |
| 红色/高风险 | #dc2626 / #ef4444 | 告警、高风险标识 |
| 红色浅底 | #fef2f2 | 高风险行背景 |
| 橙色/中风险 | #ea580c / #f59e0b | 中风险、警告标识 |
| 橙色浅底 | #fff7ed | 中风险行背景 |
| 绿色/正常 | #16a34a / #22c55e | 成功、正常、增长 |
| 绿色浅底 | #f0fdf4 | 正常状态背景 |
| 浅蓝背景 | #eff6ff | 标签、徽章底色 |
| 浅蓝头像 | #dbeafe | 员工头像背景 |

### 4.2 设计模式

- **左边框色条**：卡片左侧 3px 色条标识语义（蓝=信息 / 橙=警告 / 红=告警 / 绿=正常）
- **圆角**：统一 6px（卡片、按钮、输入框）
- **阴影**：无阴影或极轻阴影，保持扁平和专业感
- **头像**：圆形，浅蓝底色 + 姓氏，异常用户用浅红底色
- **状态指示灯**：小圆点 + box-shadow 发光（绿色=运行中）
- **字体**：系统默认字体栈（-apple-system, BlinkMacSystemFont, 'Segoe UI' 等）

### 4.3 禁止项
- 不使用 Ant Design 或任何第三方组件库（全部手写组件）
- 不使用渐变色按钮或卡片
- 不过度使用 emoji（保留少数功能性图标）
- 不出现紫色 AI 主题元素

---

## 5. 页面设计

### 5.1 使用情况（管理员首页）

**顶部统计卡**：4 张卡片并排，左边框 3px 色条，展示今日 Token 消耗、活跃人员、安全告警、接入模型数。

**图表区**：
- 折线图（7天 Token 消耗趋势）：带面积填充，白色数据点，虚线网格
- 环形图（模型用量占比）：中间显示总量，外围色段对应各模型

**底部**：
- 水平柱状图（人员用量 Top 8）：细柱，橙色标记异常用户
- 实时调用列表：头像 + 用户名 + 模型 + 时间，异常行高亮为浅橙背景

### 5.2 安全扫描

**扫描状态栏**：绿色脉动指示灯 + 上次扫描时间 + 扫描间隔 + "立即扫描"按钮。

**风险统计卡**：4 张卡片，按风险等级分色（红=高 / 橙=中 / 绿=低 / 蓝=覆盖率）。

**风险清单表**：列 = 风险描述 + 等级标签 + 涉及模型 + 涉及用户 + 检测时间 + 状态。高风险行浅红底色，中风险行无底色但有橙色前导圆点。

**筛选器**：风险等级下拉 + 类型下拉。

### 5.3 风险处置

**左右分栏布局**：
- 左侧：风险详情卡片（含风险ID、检测详情文本、异常IP等）+ 处置历史时间线
- 右侧：处置操作按钮（冻结Key、限制调用、通知用户确认、标记误报）+ 备注文本框 + 确认执行按钮

按钮按操作严重程度分级：红色边框（破坏性）、橙色边框（限制性）、蓝色边框（通知性）、灰色边框（取消性）。

### 5.4 审计看板

**顶部**：时间范围选择器 + 导出报告按钮。

**总述指标卡**：4 张卡片，总 Token 消耗、活跃用户数、风险处置率、平均响应时间。

**操作日志表**：列 = 时间 + 操作人 + 操作类型（彩色标签）+ 详情。

**效果分析**：模型利用率进度条 + 智能建议提示 + 部门用量对比柱状图。

### 5.5 配置管理

**左侧模型配置表**：列 = 模型名 + 大Key状态（绿灯/黄灯）+ 总配额 + 已分配小Key数 + 管理链接。

**右上 Key 分发**：大小 Key 统计 + 已分配的 Key 列表（大Key → 部门及人数 + Key 前缀）。

**右下人员管理**：人员列表（头像 + 姓名 + 部门 + 持有模型），已冻结用户红色标记。

### 5.6 员工视图（简化）

- **Key 概览**：显示分配给我的模型和 Key，复制按钮，配额进度条
- **使用记录**：个人调用历史列表，模型 + 时间 + Token 消耗量

---

## 6. 组件架构

### 6.1 通用组件
- `StatCard`：带左边框色条的统计卡片
- `PageHeader`：页面标题 + 面包屑
- `StatusDot`：状态指示灯（绿/黄/灰 + 可选 pulse 动画）
- `RiskBadge`：风险等级标签（红/橙/绿）
- `Avatar`：圆形用户头像（默认蓝底 + 姓氏）
- `DataTable`：统一数据表格组件
- `FilterBar`：筛选器组合

### 6.2 图表组件
- `LineChart`：折线趋势图（基于 SVG 手写，不引入图表库）
- `DonutChart`：环形占比图
- `HorizontalBar`：水平柱状排名图
- `ProgressBar`：进度条组件

### 6.3 布局组件
- `AdminLayout`：侧边栏 + 内容区
- `Sidebar`：深蓝侧边栏，按角色显示不同菜单

---

## 7. 页面路由

```
/admin/usage          → 使用情况（默认首页）
/admin/security-scan  → 安全扫描
/admin/risk-handle    → 风险处置
/admin/models         → 模型配置
/admin/keys           → Key 分发
/admin/users          → 人员管理
/admin/audit          → 审计日志
/manager/overview     → 管理者总览
/manager/audit        → 管理者审计报告
/employee/keys        → 我的 Key
/employee/usage       → 我的用量
```

---

## 8. 数据模型（Mock）

```typescript
// 统计指标
interface StatData {
  label: string;
  value: string | number;
  sub?: string;
  accent: 'blue' | 'orange' | 'red' | 'green';
}

// 风险条目
interface RiskItem {
  id: string;
  level: 'high' | 'medium' | 'low';
  description: string;
  model: string;
  user: string;
  time: string;
  status: 'pending' | 'reviewing' | 'resolved' | 'ignored';
  detail?: string;
  logs?: { time: string; action: string }[];
}

// 用户
interface User {
  id: string;
  name: string;
  department: string;
  models: string[];
  status: 'active' | 'frozen';
  dailyUsage: number;
}

// 模型配置
interface ModelConfig {
  name: string;
  bigKeyPrefix: string;
  status: 'active' | 'warning' | 'exhausted';
  dailyQuota: number;
  smallKeyCount: number;
}
```

---

## 9. 非目标（本次原型不做）

- 真实后端接口对接（使用 Mock 数据）
- 登录/认证流程（预留登录页入口，直接切换角色）
- 数据持久化
- 响应式移动端适配（仅桌面端 1440px+）
- 国际化

---

## 10. 项目结构

```
uniguard/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css              # 全局样式 + CSS 变量
│   ├── data/
│   │   └── mock.ts            # Mock 数据
│   ├── components/            # 通用组件
│   │   ├── AdminLayout.tsx
│   │   ├── Sidebar.tsx
│   │   ├── StatCard.tsx
│   │   ├── StatusDot.tsx
│   │   ├── RiskBadge.tsx
│   │   ├── Avatar.tsx
│   │   ├── DataTable.tsx
│   │   ├── LineChart.tsx
│   │   ├── DonutChart.tsx
│   │   └── HorizontalBar.tsx
│   └── pages/
│       ├── admin/
│       │   ├── UsageDashboard.tsx
│       │   ├── SecurityScan.tsx
│       │   ├── RiskHandle.tsx
│       │   ├── ModelConfig.tsx
│       │   ├── KeyDistribute.tsx
│       │   ├── UserManage.tsx
│       │   └── AuditLog.tsx
│       ├── manager/
│       │   ├── Overview.tsx
│       │   └── Audit.tsx
│       └── employee/
│           ├── MyKeys.tsx
│           └── MyUsage.tsx
```
