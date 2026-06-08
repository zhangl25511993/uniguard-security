import React, { useState, useCallback } from 'react';
import { login, loginEmployee } from '../api/admin';
import { setToken } from '../api/client';

type Role = 'admin' | 'employee';

interface Props {
  onLogin: (role: Role) => void;
}

function generateCaptcha(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

const presetAccounts: { role: Role; username: string; password: string; label: string; desc: string }[] = [
  { role: 'admin', username: 'admin', password: 'admin123', label: '管理员', desc: '默认管理员 · 全部权限' },
  { role: 'employee', username: '李铭', password: '123456', label: '普通员工', desc: '研发部 · 查看个人 Key 与用量' },
];

export const Login: React.FC<Props> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaText, setCaptchaText] = useState(generateCaptcha);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginRole, setLoginRole] = useState<'admin' | 'employee'>('admin');

  const refreshCaptcha = useCallback(() => {
    setCaptchaText(generateCaptcha());
    setCaptchaInput('');
  }, []);

  const performLogin = async (user: string, pass: string, role: Role) => {
    setError('');
    setLoading(true);
    try {
      if (role === 'admin') {
        const result = await login(user, pass);
        setToken(result.token);
        onLogin('admin');
      } else {
        const result = await loginEmployee(user, pass);
        setToken(result.token);
        onLogin('employee');
      }
    } catch (err: any) {
      setError(err?.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) { setError('请输入用户名'); return; }
    if (!password) { setError('请输入密码'); return; }
    if (password.length < 6) { setError('密码长度不能少于6位'); return; }
    if (captchaInput.toUpperCase() !== captchaText) {
      setError('验证码错误，请重新输入');
      refreshCaptcha();
      return;
    }

    await performLogin(username.trim(), password, loginRole);
  };

  return (
    <div className="login-page">
      <div className="login-page__left">
        <div className="login-page__brand">
          <div style={{ width: 88, height: 88, background: 'rgba(255,255,255,0.92)', borderRadius: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', boxShadow: '0 8px 32px rgba(0,0,0,0.18), 0 0 0 8px rgba(255,255,255,0.08)' }}>
            <img src="/红.png" alt="UniGuard" style={{ width: 64, height: 64, borderRadius: 12 }} />
          </div>
          <div className="login-page__brand-name">UniGuard</div>
          <div className="login-page__brand-desc">
            智能体安全管理平台
          </div>
        </div>
      </div>
      <div className="login-page__right">
        <form className="login-page__card" onSubmit={handleSubmit}>
          <div className="login-page__title">登录</div>
          <div className="login-page__subtitle">欢迎使用 UniGuard 智能体安全管理平台</div>

          {error && <div className="login-page__error">{error}</div>}

          <div className="login-page__role-toggle" style={{ display: 'flex', marginBottom: 20, borderRadius: 8, overflow: 'hidden', border: '1px solid #d1d5db' }}>
            <button type="button" onClick={() => setLoginRole('admin')}
              style={{ flex: 1, padding: '10px', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 500,
                background: loginRole === 'admin' ? '#dc2626' : '#fff', color: loginRole === 'admin' ? '#fff' : '#374151' }}>
              管理员
            </button>
            <button type="button" onClick={() => setLoginRole('employee')}
              style={{ flex: 1, padding: '10px', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 500,
                background: loginRole === 'employee' ? '#dc2626' : '#fff', color: loginRole === 'employee' ? '#fff' : '#374151' }}>
              员工
            </button>
          </div>

          <div className="login-page__field">
            <label className="login-page__label">用户名</label>
            <input
              className="form-input"
              type="text"
              placeholder="请输入用户名"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
            />
          </div>

          <div className="login-page__field">
            <label className="login-page__label">密码</label>
            <input
              className="form-input"
              type="password"
              placeholder="请输入密码"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <div className="login-page__field">
            <label className="login-page__label">验证码</label>
            <div className="login-page__captcha-row">
              <input
                className="form-input"
                type="text"
                placeholder="请输入验证码"
                value={captchaInput}
                onChange={e => setCaptchaInput(e.target.value)}
                maxLength={4}
                autoComplete="off"
              />
              <div className="login-page__captcha-img" onClick={refreshCaptcha} title="点击刷新验证码">
                {captchaText}
              </div>
            </div>
          </div>

          <button type="submit" className="login-page__submit" disabled={loading}>
            {loading ? '登录中...' : '登 录'}
          </button>

          <div className="login-page__presets">
            <div className="login-page__presets-title">快速演示入口</div>
            {presetAccounts.map((acc, i) => (
              <button
                key={i}
                type="button"
                className="login-page__preset-btn"
                disabled={loading}
                onClick={() => { setLoginRole(acc.role); performLogin(acc.username, acc.password, acc.role); }}
              >
                <span className="login-page__preset-role">{acc.label}</span>
                <span className="login-page__preset-desc">{acc.desc}</span>
                <span className="login-page__preset-arrow">→</span>
              </button>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
};
