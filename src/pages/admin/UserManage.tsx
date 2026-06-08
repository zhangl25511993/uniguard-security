import React, { useState, useEffect } from 'react';
import { getUsers, createUser, updateUser, freezeUser, unfreezeUser } from '../../api/admin';

interface ApiUser {
  id: number;
  name: string;
  department: string;
  email?: string;
  status: string;
}

interface CreateUserForm {
  name: string;
  department: string;
  email: string;
}

interface EditUserForm {
  name: string;
  department: string;
  email: string;
}

const emptyCreateForm: CreateUserForm = { name: '', department: '', email: '' };
const allDepts = ['研发部', '产品部', '数据组', '运营部', '设计部'];

const tabDefs = [
  { key: 'users', label: '人员列表', icon: 'fa-users' },
  { key: 'dept', label: '部门配额', icon: 'fa-sitemap' },
  { key: 'batch', label: '批量分发', icon: 'fa-share-alt' },
];

export const UserManage: React.FC = () => {
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [tab, setTab] = useState('users');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [createForm, setCreateForm] = useState<CreateUserForm>(emptyCreateForm);
  const [editForm, setEditForm] = useState<EditUserForm>(emptyCreateForm);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionTargetId, setActionTargetId] = useState<number | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || '加载用户数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const activeUsers = users.filter(u => u.status === 'active').length;
  const frozenUsers = users.filter(u => u.status === 'frozen').length;
  const departments = [...new Set(users.map(u => u.department).filter(Boolean))];
  const activeDepts = departments.length;

  const openCreateModal = () => {
    setCreateForm(emptyCreateForm);
    setShowCreateModal(true);
  };

  const openEditModal = (user: ApiUser) => {
    setEditingUserId(user.id);
    setEditForm({ name: user.name, department: user.department, email: user.email || '' });
    setShowEditModal(true);
  };

  const handleCreate = async () => {
    if (!createForm.name.trim() || !createForm.department.trim()) return;
    setActionLoading(true);
    try {
      await createUser({
        name: createForm.name.trim(),
        department: createForm.department,
        email: createForm.email.trim() || undefined,
      });
      await loadUsers();
      setShowCreateModal(false);
    } catch (err: any) {
      setError(err?.message || '创建用户失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingUserId || !editForm.name.trim() || !editForm.department.trim()) return;
    setActionLoading(true);
    try {
      await updateUser(editingUserId, {
        name: editForm.name.trim(),
        department: editForm.department,
        email: editForm.email.trim() || undefined,
      });
      await loadUsers();
      setShowEditModal(false);
    } catch (err: any) {
      setError(err?.message || '更新用户失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFreeze = async (id: number) => {
    setActionTargetId(id);
    try {
      await freezeUser(id);
      await loadUsers();
    } catch (err: any) {
      setError(err?.message || '冻结用户失败');
    } finally {
      setActionTargetId(null);
    }
  };

  const handleUnfreeze = async (id: number) => {
    setActionTargetId(id);
    try {
      await unfreezeUser(id);
      await loadUsers();
    } catch (err: any) {
      setError(err?.message || '解冻用户失败');
    } finally {
      setActionTargetId(null);
    }
  };

  if (loading) {
    return <div className="page-loading">加载中...</div>;
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn--primary" onClick={openCreateModal}>
            + 添加人员
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 16px', borderRadius: 'var(--radius-btn)', marginBottom: 16, fontSize: 13 }}>
          {error}
          <button style={{ marginLeft: 12, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12 }}
            onClick={() => setError('')}>关闭</button>
        </div>
      )}

      {/* Stats */}
      <div className="grid-4 mb-16">
        {[
          { label: '总人数', value: users.length, sub: `活跃 ${activeUsers} · 冻结 ${frozenUsers}` },
          { label: '部门数', value: activeDepts, sub: departments.join('·') || '—' },
          { label: '活跃用户', value: `${activeUsers} 人`, sub: `占比 ${users.length > 0 ? Math.round((activeUsers / users.length) * 100) : 0}%` },
          { label: '冻结用户', value: `${frozenUsers} 人`, sub: frozenUsers > 0 ? '需管理员解冻' : '无异常账户' },
        ].map((s, i) => (
          <div className="stat-card stat-card--blue" key={i}>
            <div className="stat-card__label">{s.label}</div>
            <div className="stat-card__value" style={{ fontSize: 22 }}>{s.value}</div>
            <div className="stat-card__sub stat-card__sub--muted">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Tab bar */}
      <div className="tab-bar">
        {tabDefs.map(t => (
          <button key={t.key} className={`tab-btn${tab === t.key ? ' tab-btn--active' : ''}`} onClick={() => setTab(t.key)}>
            <i className={`fa ${t.icon}`} style={{ marginRight: 6 }} />{t.label}
          </button>
        ))}
      </div>

      {/* === 人员列表 === */}
      {tab === 'users' && (
        <div className="card">
          <div className="card__header">
            <span>人员列表</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>单击行查看详情与管理</span>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>员工</th>
                <th>部门</th>
                <th>邮箱</th>
                <th>状态</th>
                <th style={{ width: 120 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 500 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 28, height: 28, borderRadius: '50%', background: u.status === 'frozen' ? '#fee2e2' : 'var(--primary-light)', color: u.status === 'frozen' ? 'var(--red)' : 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                        {u.name[0]}
                      </div>
                      {u.name}
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{u.department}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{u.email || '—'}</td>
                  <td>
                    <span className={`tag tag--${u.status === 'frozen' ? 'red' : 'green'}`}>
                      {u.status === 'frozen' ? '已冻结' : '正常'}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn--outline" style={{ padding: '2px 8px', fontSize: 10, marginRight: 4 }}
                      onClick={() => openEditModal(u)}>
                      编辑
                    </button>
                    {u.status === 'active' ? (
                      <button className="btn btn--outline" style={{ padding: '2px 8px', fontSize: 10, color: 'var(--red)' }}
                        disabled={actionTargetId === u.id}
                        onClick={() => handleFreeze(u.id)}>
                        {actionTargetId === u.id ? '...' : '冻结'}
                      </button>
                    ) : (
                      <button className="btn btn--outline" style={{ padding: '2px 8px', fontSize: 10, color: 'var(--green)' }}
                        disabled={actionTargetId === u.id}
                        onClick={() => handleUnfreeze(u.id)}>
                        {actionTargetId === u.id ? '...' : '解冻'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>暂无人员数据</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* === 部门配额 === */}
      {tab === 'dept' && (
        <div className="card">
          <div className="card__header">
            <span>部门人员概览</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>各部门人员分布</span>
          </div>
          <div className="card__body">
            <div className="flex-col" style={{ gap: 12 }}>
              {departments.map((deptName, i) => {
                const deptUsers = users.filter(u => u.department === deptName);
                const deptActive = deptUsers.filter(u => u.status === 'active').length;
                return (
                  <div key={i} style={{ padding: '14px 16px', background: '#f9fafb', borderRadius: 'var(--radius-btn)', border: '1px solid var(--border-light)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <span style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>{deptName}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 10 }}>
                          {deptUsers.length} 人 · 活跃 {deptActive}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                      {deptUsers.map(u => (
                        <span key={u.id} className={`tag tag--${u.status === 'frozen' ? 'red' : 'green'}`} style={{ fontSize: 11 }}>
                          {u.name}
                        </span>
                      ))}
                      {deptUsers.length === 0 && (
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>暂无人员</span>
                      )}
                    </div>
                  </div>
                );
              })}
              {departments.length === 0 && (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>暂无部门数据</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* === 批量分发 === */}
      {tab === 'batch' && (
        <div className="card">
          <div className="card__header">
            <span>批量 Key 分发</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>请前往 "Key 分发" 页面进行 Key 分发操作</span>
          </div>
          <div className="card__body">
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
              <i className="fa fa-share-alt" style={{ fontSize: 32, marginBottom: 12, color: 'var(--text-muted)' }} />
              <p>批量分发功能已集成至 Key 分发页面，请使用该页面选择模型和用户进行分发。</p>
            </div>
          </div>
        </div>
      )}

      {/* Create user modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 460 }}>
            <div className="modal__header">
              <span className="modal__title">添加人员</span>
              <button className="modal__close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal__body">
              <div className="flex-col" style={{ gap: 14 }}>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>姓名</label>
                  <input className="form-input" type="text" placeholder="请输入姓名"
                    value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>部门</label>
                  <select className="form-select" style={{ width: '100%', padding: '9px 12px', fontSize: 14 }}
                    value={createForm.department} onChange={e => setCreateForm({ ...createForm, department: e.target.value })}>
                    <option value="">请选择部门</option>
                    {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>邮箱（选填）</label>
                  <input className="form-input" type="email" placeholder="请输入邮箱"
                    value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn--muted-outline" onClick={() => setShowCreateModal(false)}>取消</button>
              <button className="btn btn--primary" onClick={handleCreate}
                disabled={!createForm.name.trim() || !createForm.department || actionLoading}>
                {actionLoading ? '创建中...' : '确认添加'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit user modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 460 }}>
            <div className="modal__header">
              <span className="modal__title">编辑人员</span>
              <button className="modal__close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal__body">
              <div className="flex-col" style={{ gap: 14 }}>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>姓名</label>
                  <input className="form-input" type="text" placeholder="请输入姓名"
                    value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>部门</label>
                  <select className="form-select" style={{ width: '100%', padding: '9px 12px', fontSize: 14 }}
                    value={editForm.department} onChange={e => setEditForm({ ...editForm, department: e.target.value })}>
                    <option value="">请选择部门</option>
                    {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>邮箱</label>
                  <input className="form-input" type="email" placeholder="请输入邮箱"
                    value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn--muted-outline" onClick={() => setShowEditModal(false)}>取消</button>
              <button className="btn btn--primary" onClick={handleUpdate}
                disabled={!editForm.name.trim() || !editForm.department || actionLoading}>
                {actionLoading ? '保存中...' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
