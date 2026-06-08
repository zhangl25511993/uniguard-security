# Uniguard 后端设计文档

**日期**: 2026-06-04  
**状态**: 已确认  
**目标**: 将 Uniguard 从纯前端 Mock 平台升级为具备真实 API Key 分发管理能力的全栈系统

---

## 1. 场景与角色

- **场景**: 公司内部采购多个大模型 API Key（DeepSeek、Qwen 等），通过平台分发给员工使用，统一管控配额、成本和安全
- **角色**: 管理员 (admin)、员工 (employee)
- **模式**: 透明代理 — 员工拿到平台小 Key，调用平台地址，平台转发到模型厂商

---

## 2. 技术栈

| 层 | 选型 | 原因 |
|---|---|---|
| 前端 | React + TypeScript + Vite（已有） | 不动 |
| 后端 | Express + TypeScript | 和前端同语言，生态成熟 |
| 数据库 | SQLite + better-sqlite3 | 零配置本地运行 |
| 大 Key 加密 | Node crypto AES-256-GCM | 零依赖，国标算法 |
| 密码哈希 | bcryptjs | 纯 JS，无需编译 |
| 鉴权 | jsonwebtoken (JWT) | 管理后台登录 |
| 代理 | Node 18 原生 fetch + ReadableStream | 内置流式支持 |

---

## 3. 项目结构

```
uniguard/
├── src/                    # 前端（已有）
│   ├── api/                # 新增：前端 API 请求层
│   │   ├── client.ts       #   fetch 封装（自动带 JWT）
│   │   ├── admin.ts        #   管理员 API 函数
│   │   └── employee.ts     #   员工 API 函数
│   └── ...
│
├── server/                 # 后端（全新）
│   ├── src/
│   │   ├── index.ts        # 启动入口，注册路由/中间件
│   │   ├── config.ts       # 端口、加密密钥等配置
│   │   ├── db.ts           # SQLite 初始化 + 建表
│   │   ├── seed.ts         # 种子数据（默认管理员）
│   │   ├── types.ts        # 共享类型
│   │   ├── middleware/
│   │   │   ├── auth.ts     # JWT 鉴权（/api/* 路由）
│   │   │   └── proxyAuth.ts# 小 Key 鉴权（/v1/* 代理路由）
│   │   ├── routes/
│   │   │   ├── auth.ts     # 登录/登出/获取当前用户
│   │   │   ├── adminKeys.ts     # 大 Key 管理 + 小 Key 分发
│   │   │   ├── adminUsers.ts    # 人员管理
│   │   │   ├── adminStats.ts    # 用量统计、审计日志
│   │   │   └── employeeKeys.ts  # 员工端：我的 Key、我的用量
│   │   ├── services/
│   │   │   ├── keyService.ts    # Key 生成、分发、冻结、吊销
│   │   │   ├── quotaService.ts  # 配额检查、扣减
│   │   │   └── usageService.ts  # 用量写入、统计查询
│   │   └── proxy/
│   │       └── llmProxy.ts      # 透明代理（流式转发）
│   ├── package.json
│   └── tsconfig.json
│
└── package.json            # 根：concurrently 同时启动前后端
```

---

## 4. 数据库设计

### 4.1 admins — 管理员表

| 列 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 自增 |
| username | TEXT UNIQUE | 登录名 |
| password_hash | TEXT | bcrypt 哈希 |
| created_at | TEXT | ISO 时间戳 |

### 4.2 big_keys — 大 Key 表（外部采购的模型 API Key）

| 列 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 自增 |
| model_name | TEXT | 模型名称，如 DeepSeek |
| provider_url | TEXT | 厂商 API 地址 |
| api_key_enc | TEXT | AES-256-GCM 加密后的 Key |
| daily_quota | INTEGER | 该大 Key 的日配额总量（Token） |
| status | TEXT | active / exhausted / disabled |
| created_at | TEXT | ISO 时间戳 |

### 4.3 users — 员工表

| 列 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 自增 |
| name | TEXT | 姓名 |
| department | TEXT | 部门 |
| email | TEXT | 邮箱（可选） |
| status | TEXT | active / frozen |
| created_at | TEXT | ISO 时间戳 |

### 4.4 small_keys — 小 Key 表（平台生成的分发 Key）

| 列 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 自增 |
| key_prefix | TEXT UNIQUE | 如 sk-ug-a1b2c3d4 |
| big_key_id | INTEGER FK | 关联大 Key |
| user_id | INTEGER FK | 所属员工 |
| daily_quota | INTEGER | 该小 Key 的日配额（Token） |
| expire_date | TEXT | 到期日期 ISO |
| status | TEXT | active / frozen / expired |
| created_at | TEXT | ISO 时间戳 |

### 4.5 usage_records — 用量记录表

| 列 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 自增 |
| small_key_id | INTEGER FK | 关联小 Key |
| user_id | INTEGER FK | 冗余，方便按用户查询 |
| model_name | TEXT | 模型名称 |
| prompt_tokens | INTEGER | 提示 Token 数 |
| completion_tokens | INTEGER | 生成 Token 数 |
| timestamp | TEXT | ISO 时间戳 |

### 4.6 audit_logs — 审计日志表

| 列 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 自增 |
| operator | TEXT | 操作人 |
| action | TEXT | 操作类型 |
| target | TEXT | 操作对象 |
| detail | TEXT | 详细信息 |
| created_at | TEXT | ISO 时间戳 |

### 关键设计点

- **大 Key 加密**: `api_key_enc` 用 AES-256-GCM 加密，密钥从环境变量 `ENCRYPTION_KEY` 读入，不存明文
- **小 Key 格式**: `sk-ug-{8位随机十六进制字符}`，前缀 `sk-ug-` 一眼可识别是平台颁发的 Key
- **配额双层控制**: 大 Key 有总额度（厂商账户），小 Key 有个人额度（管理员设定）
- **过期自动视为 expired**: 代理层检查 `expire_date` 和 `status`

---

## 5. API 设计

### 5.1 鉴权接口

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/auth/login` | Body: { username, password } → JWT |
| POST | `/api/auth/logout` | 清除 Cookie |
| GET | `/api/auth/me` | 返回当前管理员信息 |

### 5.2 管理员 — 大 Key 管理

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/big-keys` | 列表（不返回明文 Key） |
| POST | `/api/admin/big-keys` | 添加 { model_name, provider_url, api_key, daily_quota } |
| PUT | `/api/admin/big-keys/:id` | 修改 |
| DELETE | `/api/admin/big-keys/:id` | 删除 |

### 5.3 管理员 — 小 Key 分发与管理

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/small-keys` | 所有小 Key 列表 |
| POST | `/api/admin/small-keys/distribute` | 批量分发 { big_key_id, user_ids[], count_per_user, daily_quota, expire_days } |
| POST | `/api/admin/small-keys/:id/freeze` | 冻结 |
| POST | `/api/admin/small-keys/:id/unfreeze` | 解冻 |
| DELETE | `/api/admin/small-keys/:id` | 吊销 |

### 5.4 管理员 — 人员管理

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/users` | 用户列表 |
| POST | `/api/admin/users` | 新增 |
| PUT | `/api/admin/users/:id` | 编辑 |
| POST | `/api/admin/users/:id/freeze` | 冻结（同时冻结其所有小 Key） |

### 5.5 管理员 — 统计与审计

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/stats/overview` | 仪表盘概览 |
| GET | `/api/admin/stats/trend` | 用量趋势（?days=7） |
| GET | `/api/admin/audit-logs` | 审计日志列表 |

### 5.6 员工端

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/employee/keys` | 我的小 Key（通过员工 ID 查询，JWT 携带 user_id） |
| GET | `/api/employee/usage` | 我的用量记录 |

**注意**: 员工暂时不通过 JWT 登录管理后台。当前阶段，员工查看自己的 Key 和用量是通过 URL 参数传递员工 ID 的简化方式。正式的员工登录流程后续迭代补充。

### 5.7 透明代理

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/v1/chat/completions` | 聊天补全（支持 stream） |
| POST | `/v1/embeddings` | 嵌入向量 |
| GET | `/v1/models` | 可用模型列表 |

代理层鉴权: `Authorization: Bearer <small_key>`

---

## 6. 透明代理核心流程

### 6.1 请求处理步骤

1. **提取小 Key**: 从 `Authorization` 头取出
2. **查库验证**: 查询 `small_keys` 表 → 不存在返回 401，已过期返回 403，已冻结返回 403
3. **配额检查**: 今日已用量 + 预估用量 ≤ daily_quota → 超限返回 429
4. **查询大 Key**: 通过 `big_key_id` 查 `big_keys`，解密 `api_key_enc`
5. **改写请求**: 替换 Authorization 为大 Key，替换 URL 为厂商地址
6. **转发**: 使用 Node fetch，流式场景通过 ReadableStream pipe 逐块回传
7. **记录用量（异步）**: 从响应中提取 usage 写入 `usage_records`

### 6.2 流式代理实现

```typescript
// 核心思路（伪代码）
const response = await fetch(providerUrl, {
  method: 'POST',
  headers: { Authorization: `Bearer ${bigKey}`, 'Content-Type': 'application/json' },
  body: originalBody,
});

// 设置 SSE 响应头
res.setHeader('Content-Type', 'text/event-stream');
res.setHeader('Cache-Control', 'no-cache');
res.setHeader('Connection', 'keep-alive');

// 逐块转发
const reader = response.body.getReader();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  res.write(value);
}
res.end();
```

### 6.3 错误处理

| 场景 | HTTP 状态码 | 响应 |
|---|---|---|
| 小 Key 无效 | 401 | `{ error: "Invalid API key" }` |
| 小 Key 过期/冻结 | 403 | `{ error: "Key expired/frozen" }` |
| 配额超限 | 429 | `{ error: "Quota exceeded", daily_quota, used, reset_at }` |
| 厂商故障 | 502 | `{ error: "Upstream error" }` |
| 厂商限流 | 503 | `{ error: "Upstream rate limited" }` |
| 请求超时 | 504 | `{ error: "Upstream timeout" }` (30s) |

---

## 7. MVP 实现范围

### 7.1 本次实现 (P0)

- [ ] 数据库建表 + 种子数据（默认管理员账号）
- [ ] 管理员登录/登出（JWT）
- [ ] 大 Key CRUD（加密存储）
- [ ] 小 Key 分发（选择大 Key → 绑定员工 → 生成小 Key）
- [ ] 小 Key 管理（冻结/解冻/吊销）
- [ ] 人员管理（CRUD + 冻结）
- [ ] 透明代理 `/v1/chat/completions`（流式转发 + 配额检查）
- [ ] 用量记录写入
- [ ] 员工端 API（我的 Key、我的用量）
- [ ] 前端改造（Mock 数据替换为真实 API 调用）

### 7.2 后续迭代 (P1/P2)

- [ ] 审计日志自动记录
- [ ] 仪表盘真实用量统计
- [ ] 安全扫描检测规则
- [ ] 员工自主登录（非仅管理员登录）
- [ ] Docker 部署支持

---

## 8. 本地运行

```bash
npm install          # 安装前后端依赖
npm run seed         # 初始化数据库（创建默认管理员）
npm run dev          # 同时启动前端 :5173 + 后端 :3001
```

默认管理员: `admin / admin123`

---

## 9. 安全性

- 大 Key 使用 AES-256-GCM 加密存储，密钥不进代码仓库（通过 `.env` 或启动参数传入）
- 管理员密码 bcrypt 哈希
- 小 Key 仅存储前缀（前 12 位用于展示），完整 Key 在分发时一次性返回给管理员
- JWT 有效期 24 小时
- 代理层每次请求都做配额检查，不会漏
