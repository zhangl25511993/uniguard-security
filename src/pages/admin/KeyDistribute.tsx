import React, { useState, useEffect } from 'react';
import { getBigKeys, getAllSmallKeys, getUsers, distributeKeys, freezeSmallKey, unfreezeSmallKey, revokeSmallKey } from '../../api/admin';

// ---- Types ----
interface BigKeyItem { id: number; model_name: string; provider_url: string; api_key: string; daily_quota: number; status: string; }
interface SmallKeyItem { id: number; big_key_id: number; user_id: number; model_name?: string; user_name?: string; department?: string; daily_quota: number; total_quota?: number; used_quota?: number; status: string; key_prefix?: string; expire_days?: number; }
interface UserItem { id: number; name: string; department: string; status: string; }
interface DistributeForm { big_key_id: number; user_ids: number[]; daily_quota: number; total_quota: number; expire_days: number; }

// ---- Anomaly alert rules ----
interface AnomalyRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  threshold: number;
  unit: string;
  action: 'alert' | 'freeze' | 'notify';
}

const defaultAnomalyRules: AnomalyRule[] = [
  { id: 'AR-001', name: '单Token高频调用', description: '1小时内请求次数超过阈值', enabled: true, threshold: 1000, unit: '次/小时', action: 'freeze' },
  { id: 'AR-002', name: 'L1/L2/L3累计告警', description: '累计触发安全告警超过阈值', enabled: true, threshold: 3, unit: '次', action: 'freeze' },
  { id: 'AR-003', name: '数据泄露检测', description: '检测到Token产生的响应存在数据泄露', enabled: true, threshold: 1, unit: '次即触发', action: 'freeze' },
  { id: 'AR-004', name: '单日用量超限', description: '单Key日消耗超过配额的百分比', enabled: true, threshold: 90, unit: '%', action: 'alert' },
  { id: 'AR-005', name: '非工作时间调用', description: '非工作时间(22:00-06:00)持续调用', enabled: false, threshold: 50, unit: '次/时段', action: 'alert' },
  { id: 'AR-006', name: '跨部门模型调用', description: '使用非所属部门授权的模型', enabled: true, threshold: 1, unit: '次即触发', action: 'notify' },
];

// ---- Mock data ----
const MOCK_BIG_KEYS: BigKeyItem[] = [
  { id: 1, model_name: 'GPT-4o', provider_url: 'https://api.openai.com', api_key: 'sk-proj-****a1b2', daily_quota: 5000000, status: 'active' },
  { id: 2, model_name: 'Claude-4', provider_url: 'https://api.anthropic.com', api_key: 'sk-ant-****c3d4', daily_quota: 3000000, status: 'active' },
  { id: 3, model_name: '通义千问', provider_url: 'https://dashscope.aliyuncs.com', api_key: 'sk-****e5f6', daily_quota: 2000000, status: 'active' },
  { id: 4, model_name: 'DeepSeek', provider_url: 'https://api.deepseek.com', api_key: 'sk-****g7h8', daily_quota: 4000000, status: 'active' },
];

const MOCK_SMALL_KEYS: SmallKeyItem[] = [
  { id: 101, big_key_id: 1, user_id: 1, model_name: 'GPT-4o', user_name: '张伟', department: '客户服务部', daily_quota: 100, total_quota: 30000, used_quota: 18400, status: 'active', key_prefix: 'sk-cs-a1b2c3d4e5f6g7h8', expire_days: 90 },
  { id: 102, big_key_id: 1, user_id: 2, model_name: 'GPT-4o', user_name: '李明', department: '数据平台部', daily_quota: 200, total_quota: 60000, used_quota: 48500, status: 'active', key_prefix: 'sk-dp-i9j0k1l2m3n4o5p6', expire_days: 180 },
  { id: 103, big_key_id: 2, user_id: 3, model_name: 'Claude-4', user_name: '王芳', department: '研发中心', daily_quota: 150, total_quota: 45000, used_quota: 15000, status: 'frozen', key_prefix: 'sk-rd-q7r8s9t0u1v2w3x4', expire_days: 60 },
  { id: 104, big_key_id: 3, user_id: 4, model_name: '通义千问', user_name: '赵强', department: '国际业务部', daily_quota: 80, total_quota: 24000, used_quota: 22400, status: 'active', key_prefix: 'sk-ib-y5z6a7b8c9d0e1f2', expire_days: 365 },
  { id: 105, big_key_id: 1, user_id: 5, model_name: 'GPT-4o', user_name: '陈静', department: '市场部', daily_quota: 120, total_quota: 36000, used_quota: 31200, status: 'active', key_prefix: 'sk-mk-g3h4i5j6k7l8m9n0', expire_days: 90 },
  { id: 106, big_key_id: 4, user_id: 1, model_name: 'DeepSeek', user_name: '张伟', department: '客户服务部', daily_quota: 200, total_quota: 60000, used_quota: 12000, status: 'active', key_prefix: 'sk-cs-o1p2q3r4s5t6u7v8', expire_days: 90 },
  { id: 107, big_key_id: 4, user_id: 3, model_name: 'DeepSeek', user_name: '王芳', department: '研发中心', daily_quota: 300, total_quota: 90000, used_quota: 75000, status: 'active', key_prefix: 'sk-rd-w9x0y1z2a3b4c5d6', expire_days: 180 },
  { id: 108, big_key_id: 3, user_id: 2, model_name: '通义千问', user_name: '李明', department: '数据平台部', daily_quota: 100, total_quota: 30000, used_quota: 29100, status: 'active', key_prefix: 'sk-dp-e7f8g9h0i1j2k3l4', expire_days: 30 },
];

const MOCK_USERS: UserItem[] = [
  { id: 1, name: '张伟', department: '客户服务部', status: 'active' },
  { id: 2, name: '李明', department: '数据平台部', status: 'active' },
  { id: 3, name: '王芳', department: '研发中心', status: 'active' },
  { id: 4, name: '赵强', department: '国际业务部', status: 'active' },
  { id: 5, name: '陈静', department: '市场部', status: 'active' },
  { id: 6, name: '刘洋', department: '人力资源部', status: 'frozen' },
  { id: 7, name: '孙磊', department: '研发中心', status: 'active' },
  { id: 8, name: '周婷', department: '客户服务部', status: 'active' },
];

const emptyForm: DistributeForm = { big_key_id: 0, user_ids: [], daily_quota: 100, total_quota: 10000, expire_days: 90 };

// ==================== Format helpers ====================
const fmtK = (k: number) => k >= 1000 ? `${(k / 1000).toFixed(1)}M` : `${k}K`;
const fmtPct = (used: number, total: number) => total > 0 ? Math.round(used / total * 100) : 0;

// ==================== Department aggregation ====================
interface DeptSummary {
  name: string;
  totalQuota: number;
  usedQuota: number;
  keyCount: number;
  activeKeyCount: number;
  users: { id: number; name: string; daily_quota: number; total_quota: number; used_quota: number; status: string }[];
}

function buildDeptSummaries(keys: SmallKeyItem[], users: UserItem[]): DeptSummary[] {
  const deptMap = new Map<string, DeptSummary>();
  for (const k of keys) {
    const dept = k.department || '未分配';
    if (!deptMap.has(dept)) {
      deptMap.set(dept, { name: dept, totalQuota: 0, usedQuota: 0, keyCount: 0, activeKeyCount: 0, users: [] });
    }
    const d = deptMap.get(dept)!;
    d.totalQuota += k.total_quota || 0;
    d.usedQuota += k.used_quota || 0;
    d.keyCount++;
    if (k.status === 'active') d.activeKeyCount++;
  }
  // Add users from the dept
  for (const u of users) {
    const dept = deptMap.get(u.department);
    if (dept) {
      const userKeys = keys.filter(k => k.user_id === u.id && k.department === u.department);
      if (userKeys.length > 0) {
        dept.users.push({
          id: u.id, name: u.name,
          daily_quota: userKeys.reduce((s, k) => s + k.daily_quota, 0),
          total_quota: userKeys.reduce((s, k) => s + (k.total_quota || 0), 0),
          used_quota: userKeys.reduce((s, k) => s + (k.used_quota || 0), 0),
          status: u.status,
        });
      }
    }
  }
  return [...deptMap.values()];
}

// ==================== Key display with mask toggle ====================
const MaskedKey: React.FC<{ prefix: string }> = ({ prefix }) => {
  const [show, setShow] = useState(false);
  return (
    <span style={{ fontFamily: 'monospace', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <span>{show ? prefix : prefix.slice(0, 6) + '****' + prefix.slice(-4)}</span>
      <i
        className={`fa fa-${show ? 'eye-slash' : 'eye'}`}
        style={{ cursor: 'pointer', color: 'var(--text-muted)', fontSize: 12 }}
        onClick={() => setShow(!show)}
        title={show ? '隐藏' : '显示'}
      />
    </span>
  );
};

// ==================== Main component ====================
export const KeyDistribute: React.FC = () => {
  const [bigKeys, setBigKeys] = useState<BigKeyItem[]>(MOCK_BIG_KEYS);
  const [smallKeys, setSmallKeys] = useState<SmallKeyItem[]>(MOCK_SMALL_KEYS);
  const [users, setUsers] = useState<UserItem[]>(MOCK_USERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'keys' | 'schedule' | 'rules'>('dashboard');

  const [showDistribute, setShowDistribute] = useState(false);
  const [form, setForm] = useState<DistributeForm>(emptyForm);
  const [distributing, setDistributing] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const [drillDept, setDrillDept] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<number | null>(null);
  const [editQuota, setEditQuota] = useState(0);
  const [anomalyRules, setAnomalyRules] = useState<AnomalyRule[]>(defaultAnomalyRules);
  const [selectedDepts, setSelectedDepts] = useState<string[]>([]);

  // ---- Elastic scheduling state ----
  const [scheduleFrom, setScheduleFrom] = useState<string[]>([]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [bk, sk, us] = await Promise.all([getBigKeys(), getAllSmallKeys(), getUsers()]);
      if (Array.isArray(bk) && bk.length > 0) setBigKeys(bk);
      if (Array.isArray(sk) && sk.length > 0) setSmallKeys(sk);
      if (Array.isArray(us) && us.length > 0) setUsers(us);
    } catch { /* keep mock */ } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const activeBigKeys = bigKeys.filter(bk => bk.status === 'active');
  const deptSummaries = buildDeptSummaries(smallKeys, users);
  const totalEnterpriseQuota = activeBigKeys.reduce((s, bk) => s + bk.daily_quota, 0);
  const totalAllocated = smallKeys.filter(sk => sk.status === 'active').reduce((s, sk) => s + (sk.total_quota || 0), 0);
  const totalUsed = smallKeys.filter(sk => sk.status === 'active').reduce((s, sk) => s + (sk.used_quota || 0), 0);
  const remaining = totalEnterpriseQuota - totalAllocated;

  // ---- Distribute ----
  const openDistribute = () => { setForm(emptyForm); setShowDistribute(true); };
  const toggleUserInForm = (userId: number) => {
    setForm(prev => ({
      ...prev,
      user_ids: prev.user_ids.includes(userId) ? prev.user_ids.filter(id => id !== userId) : [...prev.user_ids, userId],
    }));
  };
  const selectAllUsersInDept = (dept: string) => {
    const deptUserIds = users.filter(u => u.department === dept && u.status === 'active').map(u => u.id);
    setForm(prev => ({
      ...prev,
      user_ids: [...new Set([...prev.user_ids, ...deptUserIds])],
    }));
  };

  const handleDistribute = async () => {
    if (!form.big_key_id || form.user_ids.length === 0 || form.daily_quota < 1 || form.total_quota < 1) return;
    // Check if enough quota
    if (form.total_quota * form.user_ids.length > remaining) {
      setError(`企业剩余额度 (${fmtK(remaining)}) 不足以分配给 ${form.user_ids.length} 人共 ${fmtK(form.total_quota * form.user_ids.length)}。请减少总额或人数。`);
      return;
    }
    setDistributing(true);
    setError('');
    try {
      await distributeKeys({
        big_key_id: form.big_key_id,
        user_ids: form.user_ids,
        daily_quota: form.daily_quota,
        expire_days: form.expire_days,
      });
      await loadData();
      setShowDistribute(false);
    } catch (err: any) {
      setError(err?.message || '分发失败');
    } finally { setDistributing(false); }
  };

  const handleFreeze = async (id: number) => { setActionLoading(id); try { await freezeSmallKey(id); await loadData(); } catch (err: any) { setError(err?.message || '冻结失败'); } finally { setActionLoading(null); } };
  const handleUnfreeze = async (id: number) => { setActionLoading(id); try { await unfreezeSmallKey(id); await loadData(); } catch (err: any) { setError(err?.message || '解冻失败'); } finally { setActionLoading(null); } };
  const handleRevoke = async (id: number) => { if (!window.confirm('确定要撤销该 Key 吗？此操作不可恢复。')) return; setActionLoading(id); try { await revokeSmallKey(id); await loadData(); } catch (err: any) { setError(err?.message || '撤销失败'); } finally { setActionLoading(null); } };

  // ---- Elastic scheduling ----
  const surplusDepts = deptSummaries.filter(d => fmtPct(d.usedQuota, d.totalQuota) < 50);
  const deficitDepts = deptSummaries.filter(d => fmtPct(d.usedQuota, d.totalQuota) > 80);
  const [schedFromDept, setSchedFromDept] = useState('');
  const [schedToDept, setSchedToDept] = useState('');
  const [schedAmount, setSchedAmount] = useState(0);

  const handleSchedule = () => {
    if (!schedFromDept || !schedToDept || schedAmount <= 0) return;
    const from = deptSummaries.find(d => d.name === schedFromDept);
    if (from && (from.totalQuota - from.usedQuota) < schedAmount) {
      setError(`${schedFromDept} 剩余可用额度不足 ${fmtK(schedAmount)}`);
      return;
    }
    setError('');
    alert(`弹性调度: 从 ${schedFromDept} 回收 ${fmtK(schedAmount)} → 分配给 ${schedToDept}`);
    setSchedAmount(0);
  };

  // ---- Anomaly rules ----
  const toggleRule = (id: string) => {
    setAnomalyRules(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
  };

  const departments = [...new Set(users.map(u => u.department).filter(Boolean))];

  if (loading && smallKeys.length === 0) return <div className="page-loading">加载中...</div>;

  // ---- Dashboard metrics ----
  const anomalyAlerts = [
    { title: '单Token高频调用', detail: 'sk-dp-i9j0... 近1小时 1,247 次调用', time: '12:35', urgent: true },
    { title: '数据泄露告警', detail: 'sk-qw-a3f1... L3检测到PII泄露', time: '10:16', urgent: true },
    { title: '余额预警', detail: '国际业务部 通义千问 余额仅剩 6.7%', time: '09:45', urgent: false },
    { title: '即将过期', detail: '数据平台部 通义千问 Key 30天后过期', time: '08:00', urgent: false },
  ];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Key 分发、配额管理、弹性调度与异常告警</span>
        <button className="btn btn--primary" onClick={openDistribute}>+ 分发 Key</button>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 16px', borderRadius: 6, marginBottom: 16, fontSize: 13 }}>
          <i className="fa fa-exclamation-circle" style={{ marginRight: 6 }} />{error}
          <button style={{ marginLeft: 12, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12 }} onClick={() => setError('')}>关闭</button>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
        {[
          { key: 'dashboard', label: '指标看板', icon: 'fa-dashboard' },
          { key: 'keys', label: '已分配Key列表', icon: 'fa-key' },
          { key: 'schedule', label: '弹性调度', icon: 'fa-balance-scale' },
          { key: 'rules', label: '告警规则', icon: 'fa-shield' },
        ].map(t => (
          <button key={t.key}
            className={`role-switcher__btn${activeTab === t.key ? ' role-switcher__btn--active' : ''}`}
            onClick={() => { setActiveTab(t.key as any); setDrillDept(null); }}
            style={{ fontSize: 13, padding: '5px 16px' }}
          >
            <i className={`fa ${t.icon}`} style={{ marginRight: 4 }} />{t.label}
          </button>
        ))}
      </div>

      {/* ==================== Dashboard ==================== */}
      {activeTab === 'dashboard' && (
        <>
          {/* Top metrics */}
          <div className="grid-4 mb-16">
            {[
              { label: '企业总额度', value: fmtK(totalEnterpriseQuota), sub: `${activeBigKeys.length} 个大Key`, accent: 'blue' as const },
              { label: '已分配', value: fmtK(totalAllocated), sub: `${smallKeys.filter(sk => sk.status === 'active').length} 个活跃小Key`, accent: 'blue' as const },
              { label: '已消耗', value: fmtK(totalUsed), sub: `${fmtPct(totalUsed, totalAllocated)}% 使用率`, accent: totalUsed > totalAllocated * 0.8 ? 'red' as const : 'green' as const },
              { label: '剩余可分配', value: fmtK(remaining), sub: remaining < totalEnterpriseQuota * 0.1 ? '余额不足!' : '可分配', accent: remaining < totalEnterpriseQuota * 0.1 ? 'red' as const : 'green' as const },
            ].map((s, i) => (
              <div className={`stat-card stat-card--${s.accent}`} key={i}>
                <div className="stat-card__label">{s.label}</div>
                <div className="stat-card__value" style={{ fontSize: 22 }}>{s.value}</div>
                <div className="stat-card__sub">{s.sub}</div>
              </div>
            ))}
          </div>

          {/* Department overview + Anomaly alerts side by side */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            {/* Department quotas */}
            <div className="card">
              <div className="card__header"><span>部门配额概览</span></div>
              <div className="card__body" style={{ padding: '10px 14px' }}>
                {deptSummaries.map(d => {
                  const pct = fmtPct(d.usedQuota, d.totalQuota);
                  return (
                    <div key={d.name} style={{ marginBottom: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 500 }}>{d.name}</span>
                        <span style={{ fontSize: 11, color: pct > 80 ? 'var(--red)' : pct > 60 ? 'var(--orange)' : 'var(--green)' }}>
                          {fmtK(d.usedQuota)} / {fmtK(d.totalQuota)} ({pct}%)
                        </span>
                      </div>
                      <div style={{ background: '#f3f4f6', borderRadius: 4, height: 6 }}>
                        <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', borderRadius: 4,
                          background: pct > 80 ? 'var(--red)' : pct > 60 ? 'var(--orange)' : 'var(--green)',
                          transition: 'width 0.3s' }} />
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                        {d.activeKeyCount}/{d.keyCount} 活跃Key · {d.users.length} 人
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Anomaly alerts */}
            <div className="card">
              <div className="card__header">
                <span>异常告警</span>
                <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 8, background: '#fecaca', color: '#991b1b' }}>
                  {anomalyAlerts.filter(a => a.urgent).length} 紧急
                </span>
              </div>
              <div className="card__body" style={{ padding: '10px 14px' }}>
                {anomalyAlerts.map((a, i) => (
                  <div key={i} style={{
                    padding: '8px 10px', marginBottom: i < anomalyAlerts.length - 1 ? 6 : 0,
                    background: a.urgent ? '#fef2f2' : '#fffbeb', borderRadius: 6,
                    borderLeft: `3px solid ${a.urgent ? 'var(--red)' : 'var(--orange)'}`,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#111827' }}>
                        {a.urgent && <i className="fa fa-exclamation-circle" style={{ color: 'var(--red)', marginRight: 4 }} />}
                        {a.title}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{a.time}</span>
                    </div>
                    <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{a.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Model distribution */}
          <div className="card">
            <div className="card__header"><span>模型Key分布</span></div>
            <div className="card__body" style={{ padding: '10px 14px' }}>
              <table className="data-table">
                <thead>
                  <tr><th>模型</th><th>大Key配额</th><th>已发小Key</th><th>活跃率</th><th>总消耗</th><th>使用率</th></tr>
                </thead>
                <tbody>
                  {activeBigKeys.map(bk => {
                    const sks = smallKeys.filter(sk => sk.big_key_id === bk.id);
                    const active = sks.filter(sk => sk.status === 'active');
                    const used = active.reduce((s, sk) => s + (sk.used_quota || 0), 0);
                    const allocated = active.reduce((s, sk) => s + (sk.total_quota || 0), 0);
                    return (
                      <tr key={bk.id}>
                        <td style={{ fontWeight: 500 }}>{bk.model_name}</td>
                        <td>{fmtK(bk.daily_quota)}/天</td>
                        <td>{sks.length} 个</td>
                        <td>{sks.length > 0 ? Math.round(active.length / sks.length * 100) : 0}%</td>
                        <td>{fmtK(used)}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{ flex: 1, background: '#f3f4f6', borderRadius: 4, height: 5 }}>
                              <div style={{ width: `${Math.min(allocated > 0 ? used / allocated * 100 : 0, 100)}%`, height: '100%', borderRadius: 4, background: used > allocated * 0.9 ? 'var(--red)' : 'var(--green)' }} />
                            </div>
                            <span style={{ fontSize: 11 }}>{allocated > 0 ? Math.round(used / allocated * 100) : 0}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ==================== Allocated Key List with drill-down ==================== */}
      {activeTab === 'keys' && (
        <>
          {!drillDept ? (
            /* Department-level view */
            <div className="card">
              <div className="card__header">
                <span>部门Key分配概览</span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>点击部门名称下钻查看员工明细</span>
              </div>
              <div className="card__body" style={{ padding: '8px 12px' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>部门</th><th>Key数量</th><th>总额度</th><th>已使用</th><th>使用率</th><th>余额</th><th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deptSummaries.map(d => {
                      const pct = fmtPct(d.usedQuota, d.totalQuota);
                      const balance = d.totalQuota - d.usedQuota;
                      return (
                        <tr key={d.name} style={{ cursor: 'pointer' }} onClick={() => setDrillDept(d.name)}>
                          <td style={{ fontWeight: 500, color: 'var(--primary)' }}>
                            <i className="fa fa-building" style={{ marginRight: 6, color: 'var(--text-muted)' }} />{d.name}
                          </td>
                          <td>{d.activeKeyCount}/{d.keyCount}</td>
                          <td style={{ fontFamily: 'monospace' }}>{fmtK(d.totalQuota)}</td>
                          <td style={{ fontFamily: 'monospace' }}>{fmtK(d.usedQuota)}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <div style={{ width: 60, background: '#f3f4f6', borderRadius: 4, height: 5 }}>
                                <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', borderRadius: 4, background: pct > 80 ? 'var(--red)' : pct > 60 ? 'var(--orange)' : 'var(--green)' }} />
                              </div>
                              <span style={{ fontSize: 11, color: pct > 80 ? 'var(--red)' : 'var(--text-secondary)' }}>{pct}%</span>
                            </div>
                          </td>
                          <td style={{ fontFamily: 'monospace', color: balance < 0 ? 'var(--red)' : 'var(--green)' }}>
                            {fmtK(balance)}
                          </td>
                          <td>
                            {balance < 0 ? (
                              <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 8, background: '#fecaca', color: '#991b1b' }}>超额</span>
                            ) : pct > 80 ? (
                              <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 8, background: '#fef3c7', color: '#92400e' }}>预警</span>
                            ) : (
                              <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 8, background: '#dcfce7', color: '#166534' }}>正常</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Drill-down: individual employees in department */
            <>
              <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <button className="btn btn--outline" style={{ fontSize: 12 }} onClick={() => setDrillDept(null)}>
                  <i className="fa fa-arrow-left" style={{ marginRight: 4 }} />返回部门列表
                </button>
                <span style={{ fontSize: 14, fontWeight: 600 }}>
                  <i className="fa fa-building" style={{ marginRight: 4, color: 'var(--text-muted)' }} />{drillDept}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {deptSummaries.find(d => d.name === drillDept)?.users.length || 0} 人 · {deptSummaries.find(d => d.name === drillDept)?.keyCount || 0} 个Key
                </span>
              </div>

              <div className="card">
                <div className="card__header"><span>员工Key明细</span></div>
                <div className="card__body" style={{ padding: '8px 12px' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>员工</th><th>模型</th><th>API Key</th><th>日配额</th><th>总额度</th><th>已使用</th><th>使用率</th><th>有效期</th><th>状态</th><th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {smallKeys.filter(sk => sk.department === drillDept).map(sk => {
                        const pct = fmtPct(sk.used_quota || 0, sk.total_quota || 1);
                        const isEditing = editingKey === sk.id;
                        return (
                          <tr key={sk.id}>
                            <td style={{ fontWeight: 500 }}>{sk.user_name || '—'}</td>
                            <td><span className="tag" style={{ fontSize: 10 }}>{sk.model_name}</span></td>
                            <td><MaskedKey prefix={sk.key_prefix || `sk-...${String(sk.id).slice(-4)}`} /></td>
                            <td style={{ fontFamily: 'monospace', fontSize: 11 }}>
                              {isEditing ? (
                                <input className="form-input" type="number" value={editQuota}
                                  onChange={e => setEditQuota(parseInt(e.target.value) || 0)}
                                  style={{ width: 70, padding: '2px 6px', fontSize: 11 }} />
                              ) : `${sk.daily_quota}K`}
                            </td>
                            <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{fmtK(sk.total_quota || 0)}</td>
                            <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{fmtK(sk.used_quota || 0)}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <div style={{ width: 40, background: '#f3f4f6', borderRadius: 4, height: 4 }}>
                                  <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', borderRadius: 4, background: pct > 80 ? 'var(--red)' : pct > 60 ? 'var(--orange)' : 'var(--green)' }} />
                                </div>
                                <span style={{ fontSize: 10, color: pct > 80 ? 'var(--red)' : 'var(--text-secondary)' }}>{pct}%</span>
                              </div>
                            </td>
                            <td style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                              {sk.expire_days ? `${sk.expire_days}天` : '—'}
                            </td>
                            <td>
                              <span style={{
                                fontSize: 10, padding: '2px 8px', borderRadius: 8,
                                background: sk.status === 'active' ? '#dcfce7' : '#fecaca',
                                color: sk.status === 'active' ? '#166534' : '#991b1b',
                              }}>
                                {sk.status === 'active' ? '正常' : '已冻结'}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 4 }}>
                                {isEditing ? (
                                  <>
                                    <button className="btn btn--outline" style={{ fontSize: 10, padding: '2px 6px', color: 'var(--green)' }}
                                      onClick={() => { setEditingKey(null); /* save logic */ }}>保存</button>
                                    <button className="btn btn--outline" style={{ fontSize: 10, padding: '2px 6px' }}
                                      onClick={() => setEditingKey(null)}>取消</button>
                                  </>
                                ) : (
                                  <button className="btn btn--outline" style={{ fontSize: 10, padding: '2px 6px' }}
                                    onClick={() => { setEditingKey(sk.id); setEditQuota(sk.daily_quota); }}>编辑</button>
                                )}
                                {sk.status === 'active' ? (
                                  <button className="btn btn--outline" style={{ fontSize: 10, padding: '2px 6px', color: 'var(--orange)' }}
                                    disabled={actionLoading === sk.id}
                                    onClick={() => handleFreeze(sk.id)}>冻结</button>
                                ) : (
                                  <button className="btn btn--outline" style={{ fontSize: 10, padding: '2px 6px', color: 'var(--green)' }}
                                    disabled={actionLoading === sk.id}
                                    onClick={() => handleUnfreeze(sk.id)}>解冻</button>
                                )}
                                <button className="btn btn--outline" style={{ fontSize: 10, padding: '2px 6px', color: 'var(--red)' }}
                                  disabled={actionLoading === sk.id}
                                  onClick={() => handleRevoke(sk.id)}>撤销</button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {smallKeys.filter(sk => sk.department === drillDept).length === 0 && (
                        <tr><td colSpan={10} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>该部门暂无已分配的Key</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* ==================== Elastic Scheduling ==================== */}
      {activeTab === 'schedule' && (
        <div className="card">
          <div className="card__header">
            <span>弹性调度</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>从有剩余的部门回收Token转给不够用的部门</span>
          </div>
          <div className="card__body" style={{ padding: '14px 16px' }}>
            {/* Surplus & Deficit overview */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div style={{ padding: '12px', background: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0' }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#166534', marginBottom: 8 }}>
                  <i className="fa fa-arrow-up" style={{ marginRight: 4, color: 'var(--green)' }} />额度富余部门
                </div>
                {surplusDepts.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>暂无富余部门</div>
                ) : surplusDepts.map(d => {
                  const surplus = d.totalQuota - d.usedQuota;
                  return (
                    <div key={d.name} style={{ fontSize: 12, padding: '4px 0', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{d.name}</span>
                      <span style={{ color: 'var(--green)', fontWeight: 600 }}>+{fmtK(surplus)} 可回收</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ padding: '12px', background: '#fef2f2', borderRadius: 8, border: '1px solid #fecaca' }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#991b1b', marginBottom: 8 }}>
                  <i className="fa fa-arrow-down" style={{ marginRight: 4, color: 'var(--red)' }} />额度紧缺部门
                </div>
                {deficitDepts.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>暂无紧缺部门</div>
                ) : deficitDepts.map(d => {
                  const deficit = d.usedQuota - Math.round(d.totalQuota * 0.8);
                  return (
                    <div key={d.name} style={{ fontSize: 12, padding: '4px 0', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{d.name}</span>
                      <span style={{ color: 'var(--red)', fontWeight: 600 }}>缺 {fmtK(deficit > 0 ? deficit : 0)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Scheduling form */}
            <div style={{ padding: '16px', background: '#f9fafb', borderRadius: 8 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>创建调度任务</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 10, alignItems: 'end' }}>
                <div>
                  <label style={labelStyle}>来源部门（回收）</label>
                  <select className="form-input" value={schedFromDept} onChange={e => setSchedFromDept(e.target.value)}>
                    <option value="">选择部门</option>
                    {deptSummaries.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>目标部门（分配）</label>
                  <select className="form-input" value={schedToDept} onChange={e => setSchedToDept(e.target.value)}>
                    <option value="">选择部门</option>
                    {deptSummaries.filter(d => d.name !== schedFromDept).map(d => <option key={d.name} value={d.name}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>调拨额度 (K Token)</label>
                  <input className="form-input" type="number" min={1} placeholder="例: 5000"
                    value={schedAmount || ''} onChange={e => setSchedAmount(parseInt(e.target.value) || 0)} />
                </div>
                <button className="btn btn--primary" onClick={handleSchedule}
                  disabled={!schedFromDept || !schedToDept || schedAmount <= 0}>
                  确认调度
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== Anomaly Rules ==================== */}
      {activeTab === 'rules' && (
        <div className="card">
          <div className="card__header">
            <span>Token异常使用告警规则</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>配置告警触发条件和处置策略</span>
          </div>
          <div className="card__body" style={{ padding: '10px 14px' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>规则名称</th><th>规则描述</th><th>阈值</th><th>处置动作</th><th>启用</th>
                </tr>
              </thead>
              <tbody>
                {anomalyRules.map(rule => (
                  <tr key={rule.id}>
                    <td style={{ fontWeight: 500, fontSize: 12 }}>{rule.name}</td>
                    <td style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{rule.description}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>
                      {rule.threshold} {rule.unit}
                    </td>
                    <td>
                      <span style={{
                        fontSize: 10, padding: '3px 10px', borderRadius: 8, fontWeight: 500,
                        background: rule.action === 'freeze' ? '#fecaca' : rule.action === 'alert' ? '#fef3c7' : '#e2e8f0',
                        color: rule.action === 'freeze' ? '#991b1b' : rule.action === 'alert' ? '#92400e' : '#475569',
                      }}>
                        {rule.action === 'freeze' ? '自动冻结' : rule.action === 'alert' ? '告警通知' : '仅通知'}
                      </span>
                    </td>
                    <td>
                      <div
                        onClick={() => toggleRule(rule.id)}
                        style={{
                          width: 40, height: 22, borderRadius: 11, cursor: 'pointer',
                          background: rule.enabled ? 'var(--green)' : '#d1d5db',
                          position: 'relative', transition: 'background 0.2s',
                        }}
                      >
                        <div style={{
                          width: 18, height: 18, borderRadius: '50%', background: '#fff',
                          position: 'absolute', top: 2,
                          left: rule.enabled ? 20 : 2,
                          transition: 'left 0.2s',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                        }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ marginTop: 16, padding: '12px 14px', background: '#f9fafb', borderRadius: 6 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>冻结原因说明</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                <div><i className="fa fa-circle" style={{ fontSize: 5, verticalAlign: 'middle', marginRight: 6 }} />管理员手动冻结 — 人工判断存在异常</div>
                <div><i className="fa fa-circle" style={{ fontSize: 5, verticalAlign: 'middle', marginRight: 6 }} />单Token 1小时内请求次数 &gt; 1,000次 — 自动触发</div>
                <div><i className="fa fa-circle" style={{ fontSize: 5, verticalAlign: 'middle', marginRight: 6 }} />L1/L2/L3累计触发告警 &gt; 3次 — 自动触发</div>
                <div><i className="fa fa-circle" style={{ fontSize: 5, verticalAlign: 'middle', marginRight: 6 }} />检测到该Token产生的响应存在数据泄露 — 自动触发</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== Distribute Key Modal ==================== */}
      {showDistribute && (
        <div className="modal-overlay" onClick={() => setShowDistribute(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 600 }}>
            <div className="modal__header">
              <span className="modal__title">分发 Key</span>
              <button className="modal__close" onClick={() => setShowDistribute(false)}>&times;</button>
            </div>
            <div className="modal__body">
              <div className="flex-col" style={{ gap: 14 }}>
                {/* Step 1: Select model */}
                <div>
                  <label className="form-label" style={labelStyle}>选择模型（大Key）</label>
                  <select className="form-select" style={{ width: '100%', padding: '9px 12px', fontSize: 14 }}
                    value={form.big_key_id} onChange={e => setForm({ ...form, big_key_id: parseInt(e.target.value) || 0 })}>
                    <option value={0}>请选择模型</option>
                    {activeBigKeys.map(bk => (
                      <option key={bk.id} value={bk.id}>{bk.model_name} — 配额 {fmtK(bk.daily_quota)}/天</option>
                    ))}
                  </select>
                </div>

                {/* Step 2: Select department + users */}
                <div>
                  <label className="form-label" style={labelStyle}>选择部门及人员</label>
                  <div style={{ border: '1px solid var(--border-light)', borderRadius: 8, padding: '10px 12px', maxHeight: 200, overflowY: 'auto' }}>
                    {departments.map(dept => (
                      <div key={dept} style={{ marginBottom: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>
                            <i className="fa fa-building" style={{ marginRight: 4, color: 'var(--text-muted)' }} />{dept}
                          </span>
                          <button className="role-switcher__btn" style={{ fontSize: 10, padding: '1px 8px' }}
                            onClick={() => selectAllUsersInDept(dept)}>全选</button>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginLeft: 16 }}>
                          {users.filter(u => u.department === dept && u.status === 'active').map(u => (
                            <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', fontSize: 12, padding: '3px 8px', background: form.user_ids.includes(u.id) ? 'var(--primary-light)' : '#f9fafb', borderRadius: 4 }}>
                              <input type="checkbox" checked={form.user_ids.includes(u.id)} onChange={() => toggleUserInForm(u.id)} />
                              {u.name}
                            </label>
                          ))}
                          {users.filter(u => u.department === dept && u.status === 'active').length === 0 && (
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>暂无可用人员</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Step 3: Quota settings */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="form-label" style={labelStyle}>单Key日配额（K Token）</label>
                    <input className="form-input" type="number" min={10} max={10000}
                      value={form.daily_quota} onChange={e => setForm({ ...form, daily_quota: parseInt(e.target.value) || 0 })} />
                  </div>
                  <div>
                    <label className="form-label" style={labelStyle}>总额度（K Token）</label>
                    <input className="form-input" type="number" min={100} max={1000000}
                      value={form.total_quota} onChange={e => setForm({ ...form, total_quota: parseInt(e.target.value) || 0 })} />
                  </div>
                  <div>
                    <label className="form-label" style={labelStyle}>有效期</label>
                    <select className="form-select" style={{ width: '100%', padding: '9px 12px', fontSize: 14 }}
                      value={form.expire_days} onChange={e => setForm({ ...form, expire_days: parseInt(e.target.value) })}>
                      <option value={30}>30 天</option><option value={60}>60 天</option><option value={90}>90 天</option>
                      <option value={180}>180 天</option><option value={365}>365 天</option><option value={0}>无限期</option>
                    </select>
                  </div>
                </div>

                {/* Preview */}
                <div style={{ background: '#f9fafb', borderRadius: 8, padding: '12px 14px', fontSize: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 8, color: '#111827' }}>分发预览</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>模型</span>
                    <span style={{ color: '#374151' }}>{activeBigKeys.find(bk => bk.id === form.big_key_id)?.model_name || '—'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>目标人数</span>
                    <span style={{ color: '#374151' }}>{form.user_ids.length} 人</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>每人总额</span>
                    <span style={{ color: '#374151' }}>{fmtK(form.total_quota)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>每人日配额</span>
                    <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{form.daily_quota}K</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>合计消耗</span>
                    <span style={{ color: form.total_quota * form.user_ids.length > remaining ? 'var(--red)' : 'var(--green)', fontWeight: 600 }}>
                      {fmtK(form.total_quota * form.user_ids.length)}
                      {form.total_quota * form.user_ids.length > remaining && (
                        <span style={{ marginLeft: 4, fontSize: 10 }}>⚠ 企业余额不足</span>
                      )}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>企业剩余</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{fmtK(remaining)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn--muted-outline" onClick={() => setShowDistribute(false)}>取消</button>
              <button className="btn btn--primary" onClick={handleDistribute}
                disabled={!form.big_key_id || form.user_ids.length === 0 || distributing}>
                {distributing ? '分发中...' : '确认分发'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 3,
};
