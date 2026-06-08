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

export interface TrendSeries {
  name: string;
  data: TrendPoint[];
  color: string;
  dashed?: boolean;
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
  department?: string;
}

export interface DeptQuota {
  name: string;
  used: number;
  quota: number;
  users?: UserRank[];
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

export interface TodoItem {
  id: string;
  type: 'alert' | 'overuse' | 'expire' | 'review';
  title: string;
  detail: string;
  time: string;
  urgent: boolean;
}

// --- 待办事项 ---
export const todoItems: TodoItem[] = [
  { id: 'TD-001', type: 'alert', title: '高风险告警待处置', detail: '赵强 · DeepSeek 疑似密钥泄露', time: '12:34', urgent: true },
  { id: 'TD-002', type: 'alert', title: '高风险告警待处置', detail: '李铭 · Qwen 异常高频调用超1000次/小时', time: '11:50', urgent: true },
  { id: 'TD-003', type: 'overuse', title: '配额超限预警', detail: '研发部 Token 用量已达 68%，超出同期基线', time: '10:20', urgent: true },
  { id: 'TD-004', type: 'expire', title: 'Key 即将到期', detail: '数据组 3 个小 Key 将于 6月5日到期', time: '09:00', urgent: false },
  { id: 'TD-005', type: 'review', title: '中风险待审核', detail: '王芳 · MiniMax 含疑似越权提示词', time: '10:15', urgent: false },
  { id: 'TD-006', type: 'review', title: '中风险待审核', detail: '陈雪 · 文心一言 单日用量超均值3倍', time: '09:42', urgent: false },
  { id: 'TD-007', type: 'expire', title: '配额即将重置', detail: '本月 Token 配额还有 37% 剩余，6月30日重置', time: '—', urgent: false },
];

// --- 使用情况仪表盘 ---
export const usageStats: StatItem[] = [
  { label: '今日 Token 消耗', value: '2.47M', sub: '↑ 12% 较昨日', accent: 'blue' },
  { label: '活跃人员', value: '47 / 128', sub: '覆盖率 36.7%', accent: 'blue' },
  { label: '安全告警', value: 3, sub: '2 高风险 · 1 中风险', accent: 'orange' },
  { label: '接入模型', value: 6, sub: 'DeepSeek · Qwen · MiniMax 等', accent: 'blue' },
];

export const trendData7d: TrendSeries[] = [
  {
    name: '实际消耗',
    color: '#dc2626',
    data: [
      { date: '05/28', value: 280 },
      { date: '05/29', value: 310 },
      { date: '05/30', value: 350 },
      { date: '05/31', value: 295, highlight: true },
      { date: '06/01', value: 370 },
      { date: '06/02', value: 420 },
      { date: '06/03', value: 390 },
    ],
  },
  {
    name: '配额基线',
    color: '#9ca3af',
    dashed: true,
    data: [
      { date: '05/28', value: 350 },
      { date: '05/29', value: 350 },
      { date: '05/30', value: 350 },
      { date: '05/31', value: 350 },
      { date: '06/01', value: 350 },
      { date: '06/02', value: 350 },
      { date: '06/03', value: 350 },
    ],
  },
];

export const trendData30d: TrendSeries[] = [
  {
    name: '实际消耗',
    color: '#dc2626',
    data: [
      { date: '05/05', value: 240 },
      { date: '05/09', value: 280 },
      { date: '05/13', value: 310 },
      { date: '05/17', value: 350 },
      { date: '05/21', value: 330 },
      { date: '05/25', value: 380 },
      { date: '05/29', value: 420 },
      { date: '06/02', value: 390 },
    ],
  },
  {
    name: '配额基线',
    color: '#9ca3af',
    dashed: true,
    data: [
      { date: '05/05', value: 350 },
      { date: '05/09', value: 350 },
      { date: '05/13', value: 350 },
      { date: '05/17', value: 350 },
      { date: '05/21', value: 350 },
      { date: '05/25', value: 350 },
      { date: '05/29', value: 350 },
      { date: '06/02', value: 350 },
    ],
  },
];

export const trendDataMonth: TrendSeries[] = [
  {
    name: '实际消耗',
    color: '#dc2626',
    data: [
      { date: '06/01', value: 370 },
      { date: '06/02', value: 420 },
      { date: '06/03', value: 390 },
    ],
  },
  {
    name: '配额基线',
    color: '#9ca3af',
    dashed: true,
    data: [
      { date: '06/01', value: 350 },
      { date: '06/02', value: 350 },
      { date: '06/03', value: 350 },
    ],
  },
];

export const trendData = trendData7d;

export const modelUsages: ModelUsage[] = [
  { name: 'DeepSeek', pct: 35, color: '#dc2626' },
  { name: 'Qwen', pct: 25, color: '#ef4444' },
  { name: 'MiniMax', pct: 16, color: '#f87171' },
  { name: '文心一言', pct: 12, color: '#b91c1c' },
  { name: '豆包', pct: 7, color: '#fca5a5' },
  { name: '智谱GLM', pct: 5, color: '#991b1b' },
];

export const userRanks: UserRank[] = [
  { name: '李铭', usage: 350, abnormal: false, department: '研发部' },
  { name: '张伟', usage: 310, abnormal: false, department: '产品部' },
  { name: '王芳', usage: 248, abnormal: false, department: '数据组' },
  { name: '陈雪', usage: 195, abnormal: false, department: '运营部' },
  { name: '赵强', usage: 180, abnormal: true, department: '研发部' },
  { name: '刘洋', usage: 156, abnormal: false, department: '研发部' },
  { name: '孙悦', usage: 128, abnormal: false, department: '设计部' },
  { name: '周文', usage: 105, abnormal: false, department: '产品部' },
];

export const callRecords: CallRecord[] = [
  { name: '李铭', model: 'DeepSeek', task: '代码生成', time: '2min前', tokens: '12K', abnormal: false },
  { name: '王芳', model: 'Qwen', task: '文档分析', time: '5min前', tokens: '8K', abnormal: false },
  { name: '张伟', model: 'DeepSeek', task: '翻译任务', time: '8min前', tokens: '24K', abnormal: false },
  { name: '赵强', model: 'MiniMax', task: '异常调用', time: '12min前', tokens: '—', abnormal: true },
  { name: '陈雪', model: '文心一言', task: '数据查询', time: '15min前', tokens: '3K', abnormal: false },
];

// --- 部门配额 ---
export const deptQuotas: DeptQuota[] = [
  {
    name: '研发部', used: 820, quota: 1200,
    users: [
      { name: '李铭', usage: 350, abnormal: false },
      { name: '赵强', usage: 180, abnormal: true },
      { name: '刘洋', usage: 156, abnormal: false },
      { name: '马超', usage: 134, abnormal: false },
      { name: '黄丽', usage: 98, abnormal: false },
      { name: '吴杰', usage: 76, abnormal: false },
      { name: '郑宇', usage: 55, abnormal: false },
      { name: '许峰', usage: 42, abnormal: false },
      { name: '何琳', usage: 30, abnormal: false },
      { name: '林涛', usage: 22, abnormal: false },
    ],
  },
  {
    name: '产品部', used: 510, quota: 800,
    users: [
      { name: '张伟', usage: 310, abnormal: false },
      { name: '周文', usage: 105, abnormal: false },
      { name: '杨光', usage: 88, abnormal: false },
      { name: '方婷', usage: 65, abnormal: false },
      { name: '曹磊', usage: 48, abnormal: false },
      { name: '彭静', usage: 35, abnormal: false },
      { name: '田宇', usage: 28, abnormal: false },
      { name: '沈悦', usage: 20, abnormal: false },
      { name: '姚远', usage: 15, abnormal: false },
      { name: '崔浩', usage: 10, abnormal: false },
    ],
  },
  {
    name: '数据组', used: 380, quota: 600,
    users: [
      { name: '王芳', usage: 248, abnormal: false },
      { name: '冯磊', usage: 102, abnormal: false },
      { name: '蒋明', usage: 76, abnormal: false },
      { name: '韩雪', usage: 54, abnormal: false },
      { name: '秦刚', usage: 38, abnormal: false },
      { name: '魏芳', usage: 25, abnormal: false },
      { name: '苏琳', usage: 18, abnormal: false },
      { name: '潘峰', usage: 12, abnormal: false },
      { name: '董宇', usage: 8, abnormal: false },
      { name: '袁浩', usage: 5, abnormal: false },
    ],
  },
  {
    name: '运营部', used: 280, quota: 500,
    users: [
      { name: '陈雪', usage: 195, abnormal: false },
      { name: '吕涛', usage: 76, abnormal: false },
      { name: '施琳', usage: 45, abnormal: false },
      { name: '章明', usage: 32, abnormal: false },
      { name: '龙飞', usage: 22, abnormal: false },
      { name: '万芳', usage: 16, abnormal: false },
      { name: '段宇', usage: 12, abnormal: false },
      { name: '赖强', usage: 8, abnormal: false },
      { name: '龚丽', usage: 5, abnormal: false },
      { name: '侯杰', usage: 3, abnormal: false },
    ],
  },
  {
    name: '设计部', used: 195, quota: 400,
    users: [
      { name: '孙悦', usage: 128, abnormal: false },
      { name: '丁伟', usage: 55, abnormal: false },
      { name: '程芳', usage: 35, abnormal: false },
      { name: '陆明', usage: 22, abnormal: false },
      { name: '汤静', usage: 15, abnormal: false },
      { name: '范强', usage: 10, abnormal: false },
      { name: '金鑫', usage: 7, abnormal: false },
      { name: '陶琳', usage: 5, abnormal: false },
      { name: '贾宇', usage: 3, abnormal: false },
      { name: '温浩', usage: 2, abnormal: false },
    ],
  },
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
    id: 'RISK-20240602-0034', level: 'high',
    description: '疑似密钥泄露 — 短时间内从3个异常IP调用',
    model: 'DeepSeek', user: '赵强', time: '12:34', status: 'pending',
    detail: '该用户的小 Key 在过去 30 分钟内从 3 个异常 IP 地址（地理位置分散：北京、新加坡、阿姆斯特丹）发起 API 调用，调用模式与正常使用行为偏离度 98%。存在密钥明文泄露或共享滥用风险。',
    keyId: 'sk-ds...9p2q',
    logs: [
      { time: '12:35', action: '系统自动标记为高风险，推送告警至管理员' },
      { time: '12:38', action: '管理员 <b>周文</b> 将该 Key 临时冻结' },
    ],
  },
  {
    id: 'RISK-20240602-0028', level: 'high',
    description: '异常高频调用 — 1小时内请求超过1000次',
    model: 'Qwen', user: '李铭', time: '11:50', status: 'pending',
    detail: '该用户的 API 调用频率在过去1小时内飙升至1024次，远超该用户日均调用频率（约50次/小时）。调用内容集中在批量文本生成，疑似自动化脚本。',
    keyId: 'sk-qw...c3d4',
    logs: [
      { time: '11:50', action: '系统自动标记为高风险' },
    ],
  },
  {
    id: 'RISK-20240602-0021', level: 'medium',
    description: '敏感词调用 — 含疑似越权提示词',
    model: 'MiniMax', user: '王芳', time: '10:15', status: 'reviewing',
    detail: '检测到该用户发送的提示词中包含疑似越权获取系统信息的指令。经初步分析，可能属于无意的安全测试行为。',
    keyId: 'sk-mm...e5f6',
    logs: [
      { time: '10:15', action: '系统标记为中风险' },
      { time: '10:30', action: '管理员 <b>周文</b> 开始审核' },
    ],
  },
  {
    id: 'RISK-20240602-0015', level: 'medium',
    description: '用量异常突增 — 单日用量超均值3倍',
    model: '文心一言', user: '陈雪', time: '09:42', status: 'reviewing',
    detail: '用户陈雪今日 Token 消耗量达 195K，超过其日均消耗（约65K）的3倍。需确认是否为正常的项目冲刺使用。',
    keyId: 'sk-wx...g7h8',
    logs: [
      { time: '09:42', action: '系统标记为中风险' },
    ],
  },
  {
    id: 'RISK-20240602-0007', level: 'low',
    description: '新设备登录 — 首次从未知设备访问',
    model: 'DeepSeek', user: '刘洋', time: '08:20', status: 'ignored',
    detail: '用户刘洋首次从一台新 Mac 设备发起 API 调用，设备指纹未在历史记录中出现。',
    keyId: 'sk-ds...a1b2',
    logs: [
      { time: '08:20', action: '系统标记为低风险' },
      { time: '08:25', action: '管理员 <b>周文</b> 标记为已忽略（确认是新员工设备）' },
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
  { time: '12:38', operator: '管理员·周文', type: '冻结Key', typeColor: '#ef4444', detail: '冻结 sk-ds...9p2q（赵强·DeepSeek）' },
  { time: '11:50', operator: '系统', type: '告警触发', typeColor: '#ea580c', detail: '检测到异常高频调用（李铭·Qwen）' },
  { time: '10:30', operator: '管理员·周文', type: '分配Key', typeColor: '#dc2626', detail: '为研发部3人分配 DeepSeek 小 Key' },
  { time: '09:15', operator: '管理员·周文', type: '配额调整', typeColor: '#16a34a', detail: '张伟的 Qwen 配额提升至 500K/日' },
  { time: '08:05', operator: '管理员·周文', type: '新增用户', typeColor: '#dc2626', detail: '新员工刘洋入职，创建账号并分配 Key' },
];

export const modelEfficiencies: ModelEfficiency[] = [
  { name: 'DeepSeek', rate: 89, color: '#dc2626' },
  { name: 'Qwen', rate: 76, color: '#ef4444' },
  { name: 'MiniMax', rate: 45, color: '#f59e0b' },
  { name: '文心一言', rate: 32, color: '#f87171' },
];

export const deptUsages: DepartmentUsage[] = [
  { name: '研发', value: 72 },
  { name: '产品', value: 50 },
  { name: '运营', value: 35 },
  { name: '设计', value: 28 },
];

// --- 模型配置 ---
export const modelConfigs: ModelConfigItem[] = [
  { name: 'DeepSeek', bigKeyPrefix: 'sk-ds-...', status: 'active', dailyQuota: '2M / 天', smallKeyCount: 35 },
  { name: 'Qwen', bigKeyPrefix: 'sk-qw-...', status: 'active', dailyQuota: '1.5M / 天', smallKeyCount: 28 },
  { name: 'MiniMax', bigKeyPrefix: 'sk-mm-...', status: 'warning', dailyQuota: '800K / 天', smallKeyCount: 12 },
  { name: '文心一言', bigKeyPrefix: 'sk-wx-...', status: 'active', dailyQuota: '500K / 天', smallKeyCount: 8 },
  { name: '豆包', bigKeyPrefix: 'sk-db-...', status: 'active', dailyQuota: '600K / 天', smallKeyCount: 15 },
  { name: '智谱GLM', bigKeyPrefix: 'sk-zp-...', status: 'active', dailyQuota: '400K / 天', smallKeyCount: 10 },
];

// --- Key 分发 ---
export const keyMappings: KeyMapping[] = [
  { bigKey: 'DeepSeek', department: '研发部', count: 35, prefix: 'sk-ds...a1b2' },
  { bigKey: 'Qwen', department: '产品部', count: 28, prefix: 'sk-qw...c3d4' },
  { bigKey: 'MiniMax', department: '数据组', count: 12, prefix: 'sk-mm...e5f6' },
  { bigKey: '文心一言', department: '运营部', count: 8, prefix: 'sk-wx...g7h8' },
];

// --- 人员管理 ---
export const users: UserItem[] = [
  { id: '1', name: '李铭', department: '研发部', models: ['DeepSeek', 'Qwen'], status: 'active' },
  { id: '2', name: '张伟', department: '产品部', models: ['Qwen', '文心一言'], status: 'active' },
  { id: '3', name: '赵强', department: '研发部', models: ['DeepSeek'], status: 'frozen' },
  { id: '4', name: '王芳', department: '数据组', models: ['MiniMax', 'DeepSeek'], status: 'active' },
  { id: '5', name: '陈雪', department: '运营部', models: ['文心一言'], status: 'active' },
  { id: '6', name: '刘洋', department: '研发部', models: ['DeepSeek'], status: 'active' },
  { id: '7', name: '孙悦', department: '设计部', models: ['Qwen'], status: 'active' },
  { id: '8', name: '周文', department: '产品部', models: ['DeepSeek', 'MiniMax'], status: 'active' },
];

// --- 员工数据 ---
export const employeeKeys: EmployeeKeyData[] = [
  { model: 'DeepSeek', keyPrefix: 'sk-ds-x1y2z3...', quota: 100000, used: 72000 },
  { model: 'Qwen', keyPrefix: 'sk-qw-a4b5c6...', quota: 50000, used: 23000 },
];

export const employeeUsages: EmployeeUsageRecord[] = [
  { model: 'DeepSeek', task: '代码生成', time: '14:30', tokens: 4500 },
  { model: 'DeepSeek', task: '代码审查', time: '13:15', tokens: 8200 },
  { model: 'Qwen', task: '文档翻译', time: '11:00', tokens: 3200 },
  { model: 'DeepSeek', task: '单元测试编写', time: '09:45', tokens: 12000 },
  { model: 'Qwen', task: '需求分析', time: '08:30', tokens: 5600 },
];

// --- 管理者总览 ---
export const managerOverviewStats: StatItem[] = [
  { label: '本月 Token 消耗', value: '18.2M', sub: '↑ 8.3% 月环比', accent: 'blue' },
  { label: '活跃团队', value: '4 个部门', sub: '研发·产品·运营·设计', accent: 'blue' },
  { label: '待处置风险', value: 2, sub: '2 高风险', accent: 'red' },
  { label: 'ROI 评分', value: 'A', sub: 'Token 利用率 82%', accent: 'green' },
];
