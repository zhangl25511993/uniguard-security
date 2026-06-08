import React, { useState, useEffect } from 'react';
import { StatusDot } from '../../components/StatusDot';
import { getBigKeys, createBigKey, deleteBigKey } from '../../api/admin';

interface BigKeyItem {
  id: number;
  model_name: string;
  provider_url: string;
  api_key: string;
  daily_quota: number;
  status: string;
  created_at?: string;
}

interface AddModelForm {
  model_name: string;
  provider_url: string;
  api_key: string;
  daily_quota: number;
}

const emptyForm: AddModelForm = { model_name: '', provider_url: '', api_key: '', daily_quota: 500000 };

const MOCK_MODELS: BigKeyItem[] = [
  { id: 1, model_name: 'GPT-4o', provider_url: 'https://api.openai.com/v1', api_key: 'sk-proj-***', daily_quota: 5000000, status: 'active' },
  { id: 2, model_name: 'Claude-4', provider_url: 'https://api.anthropic.com', api_key: 'sk-ant-***', daily_quota: 3000000, status: 'active' },
  { id: 3, model_name: '通义千问', provider_url: 'https://dashscope.aliyuncs.com', api_key: 'sk-***', daily_quota: 2000000, status: 'warning' },
  { id: 4, model_name: 'DeepSeek-V3', provider_url: 'https://api.deepseek.com/v1', api_key: 'sk-***', daily_quota: 1000000, status: 'active' },
  { id: 5, model_name: '文心一言', provider_url: 'https://aip.baidubce.com', api_key: 'ak-***', daily_quota: 800000, status: 'exhausted' },
];

export const ModelConfig: React.FC = () => {
  const [models, setModels] = useState<BigKeyItem[]>(MOCK_MODELS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<AddModelForm>(emptyForm);
  const [actionLoading, setActionLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadModels = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getBigKeys();
      if (Array.isArray(data) && data.length > 0) setModels(data);
    } catch {
      // Use mock data already set as default
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModels();
  }, []);

  const openAdd = () => {
    setForm(emptyForm);
    setShowModal(true);
  };

  const handleAdd = async () => {
    if (!form.model_name.trim() || !form.provider_url.trim() || !form.api_key.trim()) return;
    setActionLoading(true);
    try {
      await createBigKey({
        model_name: form.model_name.trim(),
        provider_url: form.provider_url.trim(),
        api_key: form.api_key.trim(),
        daily_quota: form.daily_quota,
      });
      await loadModels();
      setShowModal(false);
    } catch (err: any) {
      setError(err?.message || '接入模型失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('确定要删除该模型的大 Key 吗？删除后相关小 Key 也将失效。')) return;
    setDeletingId(id);
    try {
      await deleteBigKey(id);
      await loadModels();
    } catch (err: any) {
      setError(err?.message || '删除失败');
    } finally {
      setDeletingId(null);
    }
  };

  const statusToDisplay = (status: string): 'active' | 'warning' | 'inactive' => {
    if (status === 'active') return 'active';
    if (status === 'warning' || status === 'exhausted') return 'warning';
    return 'inactive';
  };

  const statusLabel = (status: string): string => {
    if (status === 'active') return '活跃';
    if (status === 'warning') return '配额预警';
    if (status === 'exhausted') return '已耗尽';
    return status;
  };

  if (loading) {
    return <div className="page-loading">加载中...</div>;
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
        <button className="btn btn--primary" onClick={openAdd}>+ 接入模型</button>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 16px', borderRadius: 'var(--radius-btn)', marginBottom: 16, fontSize: 13 }}>
          {error}
          <button style={{ marginLeft: 12, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12 }}
            onClick={() => setError('')}>关闭</button>
        </div>
      )}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>模型</th>
              <th>接口地址</th>
              <th>大 Key 状态</th>
              <th>日配额</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {models.map((m) => (
              <tr key={m.id}>
                <td style={{ fontWeight: 500 }}>{m.model_name}</td>
                <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-secondary)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {m.provider_url}
                </td>
                <td>
                  <StatusDot
                    status={statusToDisplay(m.status)}
                    label={statusLabel(m.status)}
                    pulse={m.status === 'active'}
                  />
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>{(m.daily_quota / 1000).toFixed(0)}K / 天</td>
                <td>
                  <button className="btn btn--danger-outline" style={{ padding: '3px 10px', fontSize: 11 }}
                    disabled={deletingId === m.id}
                    onClick={() => handleDelete(m.id)}>
                    {deletingId === m.id ? '删除中...' : '删除'}
                  </button>
                </td>
              </tr>
            ))}
            {models.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>暂无接入模型</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 500 }}>
            <div className="modal__header">
              <span className="modal__title">接入新模型</span>
              <button className="modal__close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal__body">
              <div className="flex-col" style={{ gap: 14 }}>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>模型名称</label>
                  <input className="form-input" type="text" placeholder="例如: DeepSeek, Qwen, GPT-4"
                    value={form.model_name} onChange={e => setForm({ ...form, model_name: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>接口地址 (Provider URL)</label>
                  <input className="form-input" type="text" placeholder="https://api.example.com/v1/chat"
                    value={form.provider_url} onChange={e => setForm({ ...form, provider_url: e.target.value })} />
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3, display: 'block' }}>
                    模型供应商的 API 端点地址
                  </span>
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>大 Key (API Key)</label>
                  <input className="form-input" type="password" placeholder="sk-xxxxxxxx"
                    value={form.api_key} onChange={e => setForm({ ...form, api_key: e.target.value })} />
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3, display: 'block' }}>
                    输入从模型供应商获取的 API Key，将作为大 Key 统一管理
                  </span>
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>每日配额上限 (Token)</label>
                  <input className="form-input" type="number" min={10000} step={10000}
                    value={form.daily_quota} onChange={e => setForm({ ...form, daily_quota: parseInt(e.target.value) || 0 })} />
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3, display: 'block' }}>
                    例如: 500000 = 500K Token/天, 2000000 = 2M Token/天
                  </span>
                </div>
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn--muted-outline" onClick={() => setShowModal(false)}>取消</button>
              <button className="btn btn--primary" onClick={handleAdd}
                disabled={!form.model_name.trim() || !form.provider_url.trim() || !form.api_key.trim() || actionLoading}>
                {actionLoading ? '接入中...' : '确认接入'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
