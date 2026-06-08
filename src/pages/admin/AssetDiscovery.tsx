import React, { useState, useEffect, useCallback } from 'react';
import { downloadCSV, downloadJSON } from '../../utils/export';
import { getScanTasks, createScanTask, ScanTaskItem } from '../../api/scanTask';

// ---- Scan task record interface ----
interface ScanTaskRecord {
  id: string;
  name: string;
  targets: string;
  scanType: 'active_scan' | 'passive_discovery';
  fingerprint: string;
  ports: string;
  status: 'completed' | 'running' | 'failed';
  creator: string;
  createdAt: string;
  result: { found: number; risk: number; coverage: string };
  duration: string;
}

const FALLBACK_SCAN_RECORDS: ScanTaskRecord[] = [
  { id: 'SCAN-001', name: '首次全网扫描', targets: '10.0.0.0/16, 192.168.1.0/24', scanType: 'active_scan', fingerprint: 'AI服务指纹库 v2.3', ports: '常用AI端口', status: 'completed', creator: '周文', createdAt: '2026-06-07 14:00', result: { found: 42, risk: 12, coverage: '89%' }, duration: '3分28秒' },
  { id: 'SCAN-002', name: '网段扫描-10.10.2', targets: '10.10.2.0/24', scanType: 'active_scan', fingerprint: 'AI服务指纹库 v2.3', ports: '8080,9000-9100', status: 'completed', creator: '周文', createdAt: '2026-06-07 10:30', result: { found: 28, risk: 5, coverage: '76%' }, duration: '4分12秒' },
  { id: 'SCAN-003', name: '核心网关流量监听', targets: '网关镜像 10.0.0.1:443', scanType: 'passive_discovery', fingerprint: 'AI服务指纹库 v2.3', ports: '全端口', status: 'running', creator: '系统', createdAt: '2026-06-06 09:00', result: { found: 96, risk: 18, coverage: '持续更新' }, duration: '--' },
  { id: 'SCAN-004', name: '研发网段排查', targets: '10.10.5.0/24', scanType: 'active_scan', fingerprint: 'AI服务指纹库 v2.2', ports: '常用AI端口', status: 'failed', creator: '李明', createdAt: '2026-06-05 16:20', result: { found: 0, risk: 0, coverage: '0%' }, duration: '1分52秒' },
  { id: 'SCAN-005', name: '定期周扫描-第23周', targets: '10.0.0.0/8 (排除DMZ)', scanType: 'active_scan', fingerprint: 'AI服务指纹库 v2.3', ports: '80,443,8080,11434,3000', status: 'completed', creator: '周文', createdAt: '2026-06-04 08:00', result: { found: 67, risk: 23, coverage: '92%' }, duration: '8分15秒' },
];

const manualAssets = [
  { id: 'MAN-001', name: '翻译助手', type: 'API端点', dept: '国际业务部',
    addTime: '2026-06-05 16:20', source: 'Excel批量导入', count: 5 },
  { id: 'MAN-002', name: '邮件助手', type: '智能体', dept: '行政管理部',
    addTime: '2026-06-03 10:15', source: '手动录入', count: 1 },
];

// ---- Status colors ----
const statusConfig: Record<string, { color: string; bg: string; label: string }> = {
  completed: { color: '#16a34a', bg: '#dcfce7', label: '已完成' },
  running: { color: '#2563eb', bg: '#eff6ff', label: '进行中' },
  failed: { color: '#dc2626', bg: '#fef2f2', label: '失败' },
};

// ==================== Scan Records Tab ====================
const ScanRecordsTab: React.FC = () => {
  const [records, setRecords] = useState<ScanTaskRecord[]>(FALLBACK_SCAN_RECORDS);
  const [detailOpen, setDetailOpen] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getScanTasks();
      if (Array.isArray(data) && data.length > 0) {
        setRecords(data.map((t: ScanTaskItem) => {
          const fallback = FALLBACK_SCAN_RECORDS.find(f => f.id === t.id);
          if (fallback) return fallback;
          return {
            id: t.id || `SCAN-${Date.now()}`,
            name: t.name || t.id || '',
            targets: '—',
            scanType: (t.type === 'passive_discovery' ? 'passive_discovery' : 'active_scan') as ScanTaskRecord['scanType'],
            fingerprint: 'AI服务指纹库 v2.3',
            ports: '—',
            status: ((t.status === 'running' || t.status === 'failed') ? t.status : 'completed') as ScanTaskRecord['status'],
            creator: '—',
            createdAt: t.created_at || '',
            result: { found: t.found_count || 0, risk: 0, coverage: t.coverage || '—' },
            duration: t.duration || '—',
          };
        }));
      }
    } catch { /* keep fallback */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRecords(); }, [loadRecords]);

  const handleDelete = (id: string) => {
    if (!window.confirm(`确定要删除扫描记录 ${id} 吗？`)) return;
    setRecords(prev => prev.filter(r => r.id !== id));
  };

  const selectedRecord = records.find(r => r.id === detailOpen);

  return (
    <div className="card__body" style={{ padding: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          共 {records.length} 条扫描记录
        </span>
        <button className="btn btn--outline" style={{ fontSize: 12 }} onClick={loadRecords} disabled={loading}>
          <i className={`fa fa-refresh${loading ? ' fa-spin' : ''}`} style={{ marginRight: 4 }} />刷新
        </button>
      </div>

      <table className="data-table">
        <thead>
          <tr>
            <th>任务名称</th>
            <th>扫描目标</th>
            <th>扫描类型</th>
            <th>指纹/端口</th>
            <th>任务状态</th>
            <th>创建人</th>
            <th>创建时间</th>
            <th>扫描结果</th>
            <th>详情</th>
            <th>删除</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => {
            const st = statusConfig[r.status] || statusConfig.completed;
            return (
              <React.Fragment key={r.id}>
                <tr>
                  <td style={{ fontWeight: 500, fontSize: 12 }}>{r.name}</td>
                  <td style={{ fontSize: 11, fontFamily: 'monospace', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.targets}
                  </td>
                  <td>
                    <span className="tag" style={{ fontSize: 10, background: r.scanType === 'active_scan' ? '#eff6ff' : '#f0fdf4', color: r.scanType === 'active_scan' ? '#2563eb' : '#16a34a' }}>
                      {r.scanType === 'active_scan' ? '主动扫描' : '被动发现'}
                    </span>
                  </td>
                  <td style={{ fontSize: 11 }}>
                    <div style={{ color: '#374151' }}>{r.fingerprint}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>{r.ports}</div>
                  </td>
                  <td>
                    <span style={{
                      fontSize: 11, padding: '3px 10px', borderRadius: 10, fontWeight: 500,
                      background: st.bg, color: st.color,
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                    }}>
                      <span style={{
                        width: 6, height: 6, borderRadius: '50%', background: st.color,
                        animation: r.status === 'running' ? 'pulse 2s infinite' : 'none',
                      }} />
                      {st.label}
                    </span>
                  </td>
                  <td style={{ fontSize: 12 }}>{r.creator}</td>
                  <td style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{r.createdAt}</td>
                  <td>
                    <div style={{ fontSize: 12 }}>
                      <span style={{ color: r.result.found > 0 ? 'var(--green)' : 'var(--text-muted)', fontWeight: 600 }}>
                        {r.result.found}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}> 资产</span>
                      {r.result.risk > 0 && (
                        <span style={{ marginLeft: 4, fontSize: 10, color: 'var(--red)' }}>
                          <i className="fa fa-exclamation-triangle" style={{ marginRight: 2 }} />{r.result.risk}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>覆盖率 {r.result.coverage} · {r.duration}</div>
                  </td>
                  <td>
                    <button
                      className="btn btn--outline"
                      style={{ fontSize: 10, padding: '3px 10px' }}
                      onClick={() => setDetailOpen(detailOpen === r.id ? null : r.id)}
                    >
                      <i className="fa fa-eye" style={{ marginRight: 3 }} />{detailOpen === r.id ? '收起' : '详情'}
                    </button>
                  </td>
                  <td>
                    <button
                      className="btn btn--outline"
                      style={{ fontSize: 10, padding: '3px 8px', color: 'var(--red)' }}
                      onClick={() => handleDelete(r.id)}
                    >
                      <i className="fa fa-trash" />
                    </button>
                  </td>
                </tr>
                {/* Expandable detail row */}
                {detailOpen === r.id && (
                  <tr key={`${r.id}-detail`}>
                    <td colSpan={10} style={{ padding: '12px 16px', background: '#f9fafb', borderBottom: '2px solid var(--primary-light)' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, fontSize: 12 }}>
                        <div>
                          <div style={{ fontWeight: 600, marginBottom: 6, color: '#111827' }}>任务信息</div>
                          <div style={{ color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                            <div>任务ID: {r.id}</div>
                            <div>任务名称: {r.name}</div>
                            <div>创建人: {r.creator}</div>
                            <div>创建时间: {r.createdAt}</div>
                            <div>耗时: {r.duration}</div>
                          </div>
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, marginBottom: 6, color: '#111827' }}>扫描配置</div>
                          <div style={{ color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                            <div>扫描类型: {r.scanType === 'active_scan' ? '主动扫描' : '被动发现'}</div>
                            <div>扫描目标: {r.targets}</div>
                            <div>端口范围: {r.ports}</div>
                            <div>指纹库: {r.fingerprint}</div>
                          </div>
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, marginBottom: 6, color: '#111827' }}>扫描结果</div>
                          <div style={{ color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                            <div>发现资产: <strong style={{ color: 'var(--green)' }}>{r.result.found}</strong> 个</div>
                            <div>风险资产: <strong style={{ color: 'var(--red)' }}>{r.result.risk}</strong> 个</div>
                            <div>覆盖率: {r.result.coverage}</div>
                            <div>状态: <span style={{ color: statusConfig[r.status].color }}>{statusConfig[r.status].label}</span></div>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
          {records.length === 0 && (
            <tr><td colSpan={10} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>暂无扫描记录</td></tr>
          )}
        </tbody>
      </table>

      {/* Coverage note */}
      <div style={{ marginTop: 16, padding: '10px 14px', background: '#fffbeb', borderRadius: 6, border: '1px solid #fde68a' }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4, color: '#92400e' }}>
          <i className="fa fa-exclamation-triangle" style={{ marginRight: 4 }} />覆盖率说明
        </div>
        <div style={{ fontSize: 12, color: '#78350f', lineHeight: 1.6 }}>
          当前综合覆盖率约 85%。以下场景可能影响覆盖率：VPN/微隔离环境、TLS加密流量、SDK/私有协议调用、金融/运营商高隔离网络。
          对于无法自动发现的资产，建议通过手动补录补充。首次扫描覆盖率预期 70%-90%。
        </div>
      </div>
    </div>
  );
};

// ==================== Scan Discovery Tab ====================
interface ScanRow {
  id: number;
  ip: string;
  ipError: string;
  portType: 'common' | 'all' | 'custom';
  customPorts: string;
  customPortsError: string;
}

const ScanDiscoveryTab: React.FC = () => {
  const [advanced, setAdvanced] = useState(false);
  const [step, setStep] = useState(0);
  const [taskName, setTaskName] = useState('');
  const [scanType, setScanType] = useState<'active_scan' | 'passive_discovery'>('active_scan');
  const [rows, setRows] = useState<ScanRow[]>([
    { id: 1, ip: '', ipError: '', portType: 'common', customPorts: '', customPortsError: '' },
  ]);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  let nextRowId = 2;

  const validateIp = (value: string): string => {
    if (!value.trim()) return '请输入目标IP';
    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    const cidrRegex = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/;
    const rangeRegex = /^(\d{1,3}\.){3}\d{1,3}-(\d{1,3}\.){3}\d{1,3}$/;
    if (ipRegex.test(value.trim()) || cidrRegex.test(value.trim()) || rangeRegex.test(value.trim())) return '';
    return '格式: 192.168.1.1 或 10.0.0.0/24 或 10.0.0.1-10.0.0.254';
  };

  const updateRow = (id: number, field: string, value: string) => {
    setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value, [`${field}Error`]: '' } : r));
  };

  const addRow = () => {
    const id = nextRowId++;
    setRows(prev => [...prev, { id, ip: '', ipError: '', portType: 'common', customPorts: '', customPortsError: '' }]);
  };

  const removeRow = (id: number) => { setRows(prev => prev.filter(r => r.id !== id)); };

  const canNext = (): boolean => {
    if (advanced) return taskName.trim().length > 0 || rows.some(r => r.ip.trim().length > 0);
    if (step === 0) return !!taskName.trim();
    if (step === 1) return rows.some(r => r.ip.trim().length > 0);
    return true;
  };

  const handleScan = async () => {
    setError('');
    setSuccess('');
    let hasError = false;
    const validated = rows.map(row => {
      const ipError = validateIp(row.ip);
      const customPortsError = row.portType === 'custom' && !row.customPorts.trim() ? '请输入端口' : '';
      if (ipError || customPortsError) hasError = true;
      return { ...row, ipError, customPortsError };
    });
    setRows(validated);
    if (hasError) return;

    setScanning(true);
    try {
      const targets = validated.map(r => ({
        ip: r.ip.trim(),
        ports: r.portType === 'common' ? '80,443,8080,11434'
          : r.portType === 'all' ? '1-65535'
          : r.customPorts.trim(),
      }));

      await createScanTask({
        name: taskName.trim() || `SCAN-${Date.now().toString(36).toUpperCase()}`,
        type: scanType,
        targets,
      });

      setSuccess(`扫描工单 "${taskName || '未命名'}" 已成功创建，请到「扫描工单记录」查看进度。`);
      setTaskName('');
      setRows([{ id: 1, ip: '', ipError: '', portType: 'common', customPorts: '', customPortsError: '' }]);
      setStep(0);
    } catch (err: any) {
      setError(err?.message || '扫描任务创建失败');
    } finally {
      setScanning(false);
    }
  };

  const steps = [
    { title: '基本信息', icon: 'fa-info-circle', desc: '任务名称与扫描类型' },
    { title: '扫描目标', icon: 'fa-crosshairs', desc: '配置IP和端口范围' },
    { title: '确认执行', icon: 'fa-check-circle', desc: '审核并启动扫描' },
  ];

  return (
    <div className="card__body" style={{ padding: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#1f2937' }}>
          <i className="fa fa-wpforms" style={{ marginRight: 8, color: 'var(--primary)' }} />
          {advanced ? '高级工单' : '创建扫描任务'}
        </div>
        <button
          className="btn btn--outline"
          onClick={() => { setAdvanced(!advanced); setStep(0); }}
          style={{ fontSize: 12, padding: '5px 14px' }}
        >
          <i className={`fa fa-${advanced ? 'list-alt' : 'thunderbolt'}`} style={{ marginRight: 5 }} />
          {advanced ? '切换为引导模式' : '切换为高级工单'}
        </button>
      </div>

      {/* Steps indicator (guided mode) */}
      {!advanced && (
        <div style={{ display: 'flex', gap: 0, marginBottom: 20 }}>
          {steps.map((s, i) => (
            <React.Fragment key={s.title}>
              {i > 0 && (
                <div style={{ flex: '0 0 40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ width: '100%', height: 2, background: step > i - 1 ? 'var(--primary)' : '#e5e7eb', transition: 'background 0.3s' }} />
                </div>
              )}
              <div style={{
                flex: 1, textAlign: 'center', padding: '8px 10px', borderRadius: 8,
                background: step === i ? 'var(--primary-light)' : step > i ? '#f0fdf4' : '#f9fafb',
                border: `1px solid ${step === i ? 'var(--primary)' : step > i ? '#bbf7d0' : '#e5e7eb'}`,
                transition: 'all 0.3s',
              }}>
                <div style={{ fontSize: 18, color: step >= i ? (step === i ? 'var(--primary)' : 'var(--green)') : '#d1d5db', marginBottom: 2 }}>
                  {step > i ? <i className="fa fa-check-circle" /> : <i className={`fa ${s.icon}`} />}
                </div>
                <div style={{ fontSize: 12, fontWeight: step === i ? 700 : 500, color: step === i ? 'var(--primary)' : '#374151' }}>
                  {s.title}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>{s.desc}</div>
              </div>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Step 0: Basic info */}
      {(advanced || step === 0) && (
        <div style={{ marginBottom: 20, padding: '16px', background: '#f9fafb', borderRadius: 8, border: '1px solid #f0f0f0' }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: '#374151' }}>
            <span style={stepBadgeStyle('var(--primary)')}>1</span>基本信息
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px' }}>
            <div>
              <label style={labelStyle}>任务名称 *</label>
              <input className="form-input"
                placeholder="例：首次全网扫描、网段扫描-10.10.2"
                value={taskName}
                onChange={e => setTaskName(e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle}>扫描类型</label>
              <select className="form-input" value={scanType} onChange={e => setScanType(e.target.value as any)}>
                <option value="active_scan">主动扫描 — 向目标发送探测请求</option>
                <option value="passive_discovery">被动发现 — 监听网关流量识别资产</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Step 1: Targets */}
      {(advanced || step === 1 || step === 2) && (
        <div style={{ marginBottom: 20, padding: '16px', background: step === 1 ? '#f9fafb' : '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0' }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: '#374151' }}>
            <span style={stepBadgeStyle(step > 1 ? 'var(--green)' : 'var(--primary)')}>2</span>扫描目标
          </div>

          {rows.map((row) => (
            <div key={row.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 8 }}>
              <div style={{ flex: 1 }}>
                <input className="form-input"
                  placeholder="192.168.1.1 或 10.10.1.0/24 或 192.168.0.1-192.168.0.254"
                  value={row.ip}
                  onChange={e => updateRow(row.id, 'ip', e.target.value)}
                  onBlur={() => {
                    const err = validateIp(row.ip);
                    setRows(prev => prev.map(r => r.id === row.id ? { ...r, ipError: err } : r));
                  }}
                  style={{ borderColor: row.ipError ? 'var(--red)' : undefined }}
                />
                {row.ipError && <div style={{ fontSize: 10, color: 'var(--red)', marginTop: 2 }}>{row.ipError}</div>}
              </div>
              <div style={{ width: 180 }}>
                <select className="form-input"
                  value={row.portType}
                  onChange={e => updateRow(row.id, 'portType', e.target.value)}
                >
                  <option value="common">常用AI端口</option>
                  <option value="all">全端口(1-65535)</option>
                  <option value="custom">自定义</option>
                </select>
                {row.portType === 'custom' && (
                  <div style={{ marginTop: 4 }}>
                    <input className="form-input"
                      placeholder="例: 8080,9000-9100"
                      value={row.customPorts}
                      onChange={e => updateRow(row.id, 'customPorts', e.target.value)}
                      style={{ borderColor: row.customPortsError ? 'var(--red)' : undefined }}
                    />
                    {row.customPortsError && <div style={{ fontSize: 10, color: 'var(--red)', marginTop: 2 }}>{row.customPortsError}</div>}
                  </div>
                )}
              </div>
              {rows.length > 1 && (
                <button onClick={() => removeRow(row.id)}
                  style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', padding: '9px 4px' }}
                  title="删除此目标"
                >
                  <i className="fa fa-trash" />
                </button>
              )}
            </div>
          ))}

          <button className="btn btn--outline" style={{ fontSize: 12 }} onClick={addRow}>
            <i className="fa fa-plus" style={{ marginRight: 4 }} />添加目标
          </button>
        </div>
      )}

      {/* Step 2: Review (guided only) */}
      {!advanced && step === 2 && (
        <div style={{ marginBottom: 20, padding: '16px', background: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0' }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: '#16a34a' }}>
            <span style={stepBadgeStyle('var(--green)')}>3</span>确认执行
          </div>
          <div style={{ fontSize: 12, color: '#374151', lineHeight: 1.8 }}>
            <div><strong>任务名称：</strong>{taskName || '(自动生成)'}</div>
            <div><strong>扫描类型：</strong>{scanType === 'active_scan' ? '主动扫描' : '被动发现'}</div>
            <div><strong>目标数量：</strong>{rows.length} 个</div>
            {rows.map((r) => (
              <div key={r.id} style={{ marginLeft: 12, fontSize: 11, color: '#6b7280' }}>
                <i className="fa fa-circle" style={{ fontSize: 5, verticalAlign: 'middle', marginRight: 6 }} />
                {r.ip || '(未填写)'} — {r.portType === 'common' ? '常用AI端口' : r.portType === 'all' ? '全端口' : r.customPorts || '(未填写)'}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 10, color: '#a16207', marginTop: 10, padding: '6px 10px', background: '#fffbeb', borderRadius: 4 }}>
            <i className="fa fa-exclamation-triangle" style={{ marginRight: 4 }} />
            主动扫描会向目标网段发送探测请求，请确保已获得客户授权并已将扫描IP加白。
          </div>
        </div>
      )}

      {/* Navigation (guided) / Submit (advanced) */}
      {!advanced ? (
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <button className="btn btn--outline" disabled={step === 0} onClick={() => setStep(step - 1)}
            style={{ visibility: step === 0 ? 'hidden' : 'visible' }}>
            <i className="fa fa-arrow-left" style={{ marginRight: 4 }} />上一步
          </button>
          {step < 2 ? (
            <button className="btn btn--primary" onClick={() => setStep(step + 1)} disabled={!canNext()}>
              下一步<i className="fa fa-arrow-right" style={{ marginLeft: 4 }} />
            </button>
          ) : (
            <button className="btn btn--primary" onClick={handleScan} disabled={scanning}>
              {scanning ? <><i className="fa fa-spinner fa-spin" style={{ marginRight: 6 }} />创建工单中...</>
                : <><i className="fa fa-paper-plane" style={{ marginRight: 6 }} />确认并创建扫描工单</>}
            </button>
          )}
        </div>
      ) : (
        <div style={{ marginBottom: 20 }}>
          <button className="btn btn--primary" onClick={handleScan} disabled={scanning} style={{ width: '100%', padding: '10px' }}>
            {scanning ? <><i className="fa fa-spinner fa-spin" style={{ marginRight: 6 }} />创建工单中...</>
              : <><i className="fa fa-paper-plane" style={{ marginRight: 6 }} />创建扫描工单</>}
          </button>
        </div>
      )}

      {error && (
        <div style={{ marginBottom: 16, padding: '10px 16px', background: '#fef2f2', color: 'var(--red)', borderRadius: 6, fontSize: 13 }}>
          <i className="fa fa-exclamation-circle" style={{ marginRight: 6 }} />{error}
        </div>
      )}
      {success && (
        <div style={{ marginBottom: 16, padding: '10px 16px', background: '#f0fdf4', color: '#16a34a', borderRadius: 6, fontSize: 13, border: '1px solid #bbf7d0' }}>
          <i className="fa fa-check-circle" style={{ marginRight: 6 }} />{success}
        </div>
      )}
    </div>
  );
};

// ==================== Manual Entry Tab ====================
const ManualTab: React.FC = () => {
  const [form, setForm] = useState({ name: '', type: '智能体', method: 'API', outbound: '否', dataLevel: '内部', dept: '', owner: '' });

  return (
    <div className="card__body" style={{ padding: '16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>手动录入资产</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <FormField label="资产名称">
              <input className="form-input" placeholder="输入资产名称" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </FormField>
            <div style={{ display: 'flex', gap: 10 }}>
              <FormField label="类型" style={{ flex: 1 }}>
                <select className="form-input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  <option>智能体</option><option>API端点</option><option>模型服务</option><option>SDK应用</option><option>RAG应用</option>
                </select>
              </FormField>
              <FormField label="调用方式" style={{ flex: 1 }}>
                <select className="form-input" value={form.method} onChange={e => setForm({ ...form, method: e.target.value })}>
                  <option>API</option><option>SDK</option><option>私有协议</option><option>未知</option>
                </select>
              </FormField>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <FormField label="是否出域" style={{ flex: 1 }}>
                <select className="form-input" value={form.outbound} onChange={e => setForm({ ...form, outbound: e.target.value })}>
                  <option>是</option><option>否</option>
                </select>
              </FormField>
              <FormField label="数据级别" style={{ flex: 1 }}>
                <select className="form-input" value={form.dataLevel} onChange={e => setForm({ ...form, dataLevel: e.target.value })}>
                  <option>公开</option><option>内部</option><option>敏感</option><option>受限</option>
                </select>
              </FormField>
            </div>
            <FormField label="所属部门">
              <input className="form-input" placeholder="输入部门名称" value={form.dept} onChange={e => setForm({ ...form, dept: e.target.value })} />
            </FormField>
            <FormField label="负责人">
              <input className="form-input" placeholder="输入负责人姓名" value={form.owner} onChange={e => setForm({ ...form, owner: e.target.value })} />
            </FormField>
            <button className="btn btn--primary" style={{ marginTop: 4 }}>提交录入</button>
          </div>
        </div>

        <div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>批量导入</div>
          <div style={{ padding: '20px', border: '2px dashed var(--border)', borderRadius: 8, textAlign: 'center', marginBottom: 16, cursor: 'pointer' }}>
            <i className="fa fa-cloud-upload" style={{ fontSize: 24, color: 'var(--text-muted)', marginBottom: 8 }} />
            <div style={{ fontSize: 13, fontWeight: 500 }}>拖拽 Excel 文件到此处</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
              或 <span style={{ color: 'var(--primary)', cursor: 'pointer' }}>点击选择文件</span>
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
              支持 .xlsx / .csv · <span style={{ color: 'var(--primary)', cursor: 'pointer' }}>下载标准模板</span>
            </div>
          </div>

          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>API 推送接入</div>
          <div style={{ padding: '12px', background: '#1e1e1e', borderRadius: 6, marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 4 }}>POST /api/admin/assets/bulk</div>
            <code style={{ fontSize: 10, color: '#e5e7eb', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
{`curl -X POST https://uniguard.corp.com/api/admin/assets/bulk \\
  -H "Authorization: Bearer <api_key>" \\
  -H "Content-Type: application/json" \\
  -d '[{"name":"...","type":"agent",...}]'`}
            </code>
          </div>

          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>补录记录</div>
          <table className="data-table">
            <thead>
              <tr>
                <th>资产名称</th><th>类型</th><th>来源</th><th>时间</th>
              </tr>
            </thead>
            <tbody>
              {manualAssets.map(m => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 500 }}>{m.name}</td>
                  <td><span className="tag" style={{ fontSize: 11 }}>{m.type}</span></td>
                  <td style={{ fontSize: 12 }}>{m.source}</td>
                  <td style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{m.addTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ==================== Shared components ====================
const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 3,
};

const stepBadgeStyle = (bg: string): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  width: 22, height: 22, borderRadius: '50%', background: bg, color: '#fff', fontSize: 11, marginRight: 8,
});

const FormField: React.FC<{ label: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ label, children, style }) => (
  <div style={style}>
    <label style={labelStyle}>{label}</label>
    {children}
  </div>
);

const ExportMenu: React.FC<{ onCSV: () => void; onJSON: () => void }> = ({ onCSV, onJSON }) => {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} className="btn btn--outline" style={{ fontSize: 12, padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
        <i className="fa fa-download" /> 导出
      </button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: 34, zIndex: 10, background: '#fff', border: '1px solid #e8e8e8', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', minWidth: 140, padding: 4 }}>
          {[
            { label: 'CSV 格式', icon: 'fa-file-excel-o', action: () => { onCSV(); setOpen(false); } },
            { label: 'JSON 格式', icon: 'fa-file-code-o', action: () => { onJSON(); setOpen(false); } },
          ].map(item => (
            <div key={item.label} onClick={item.action} style={{ padding: '8px 12px', cursor: 'pointer', borderRadius: 4, fontSize: 13, color: '#333' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#f5f5f5')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              <i className={`fa ${item.icon}`} style={{ marginRight: 8, color: '#888' }} />{item.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ==================== Main component ====================
export const AssetDiscovery: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'records' | 'scan' | 'manual'>('records');

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>创建扫描工单，自动发现并录入资产</span>
        <ExportMenu
          onCSV={() => downloadCSV('资产发现-扫描记录', [
            { header: '任务名称', key: 'name' as any },
            { header: '扫描时间', key: 'createdAt' as any },
            { header: '类型', key: 'scanType' as any },
            { header: '发现资产数', key: 'result.found' as any },
            { header: '状态', key: 'status' as any },
          ], FALLBACK_SCAN_RECORDS)}
          onJSON={() => downloadJSON('资产发现-扫描记录', { records: FALLBACK_SCAN_RECORDS, manualAssets })}
        />
      </div>

      <div className="card mb-16">
        <div className="card__header" style={{ padding: '0' }}>
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
            {[
              { key: 'records', label: '扫描工单记录', icon: 'fa-list-alt' },
              { key: 'scan', label: '扫描发现', icon: 'fa-search' },
              { key: 'manual', label: '手动补录', icon: 'fa-pencil-square-o' },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className="role-switcher__btn"
                style={{
                  fontSize: 13, padding: '10px 20px', border: 'none',
                  borderBottom: activeTab === tab.key ? '2px solid var(--primary)' : '2px solid transparent',
                  borderRadius: 0, background: 'none',
                  color: activeTab === tab.key ? 'var(--primary)' : 'var(--text-secondary)',
                }}
              >
                <i className={`fa ${tab.icon}`} style={{ marginRight: 6 }} />{tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'records' ? <ScanRecordsTab /> : activeTab === 'scan' ? <ScanDiscoveryTab /> : <ManualTab />}
      </div>
    </div>
  );
};
