import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout';
import { Overview } from './pages/admin/Overview';
import { ModelConfig } from './pages/admin/ModelConfig';
import { KeyDistribute } from './pages/admin/KeyDistribute';
import { UserManage } from './pages/admin/UserManage';
import { AuditLog } from './pages/admin/AuditLog';
import { TokenQuota } from './pages/admin/TokenQuota';
import { SecurityScan } from './pages/admin/SecurityScan';
import { RiskHandle } from './pages/admin/RiskHandle';
import { AgentAssess } from './pages/admin/AgentAssess';
import { AssetList } from './pages/admin/AssetList';
import { AssetDiscovery } from './pages/admin/AssetDiscovery';
import { SafetyFence } from './pages/admin/SafetyFence';
import { IntegrationSettings } from './pages/admin/IntegrationSettings';
import RulePolicy from './pages/admin/RulePolicy';
import { McpScan } from './pages/admin/McpScan';
import { SkillScan } from './pages/admin/SkillScan';
import { MyKeys } from './pages/employee/MyKeys';
import { MyUsage } from './pages/employee/MyUsage';
import { Login } from './pages/Login';

type Role = 'admin' | 'employee';

const defaultPath: Record<Role, string> = {
  admin: '/admin/overview',
  employee: '/employee/keys',
};

const App: React.FC = () => {
  const [role, setRole] = useState<Role | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);

  const handleLogin = (r: Role) => {
    setRole(r);
    setLoggedIn(true);
  };

  const handleLogout = () => {
    setLoggedIn(false);
    setRole(null);
  };

  if (!loggedIn || !role) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AdminLayout role={role} onLogout={handleLogout} />}>
          {/* 安全总览 */}
          <Route path="/admin/overview" element={<Overview />} />
          <Route path="/admin/usage" element={<Navigate to="/admin/overview" replace />} />

          {/* 资产安全 */}
          <Route path="/admin/assets" element={<AssetList />} />
          <Route path="/admin/discovery" element={<AssetDiscovery />} />
          <Route path="/admin/agent-assess" element={<AgentAssess />} />

          {/* 风险防护 */}
          <Route path="/admin/safety-fence" element={<SafetyFence />} />
          <Route path="/admin/security-scan" element={<SecurityScan />} />
          <Route path="/admin/risk-handle" element={<RiskHandle />} />
          <Route path="/admin/rules" element={<RulePolicy />} />
          <Route path="/admin/mcp-scan" element={<McpScan />} />
          <Route path="/admin/skill-scan" element={<SkillScan />} />

          {/* Token 管控 */}
          <Route path="/admin/keys" element={<KeyDistribute />} />
          <Route path="/admin/quota" element={<TokenQuota />} />
          <Route path="/admin/models" element={<ModelConfig />} />

          {/* 系统管理 */}
          <Route path="/admin/users" element={<UserManage />} />
          <Route path="/admin/audit" element={<AuditLog />} />
          <Route path="/admin/integration" element={<IntegrationSettings />} />

          {/* Employee routes */}
          <Route path="/employee/keys" element={<MyKeys />} />
          <Route path="/employee/usage" element={<MyUsage />} />

          {/* Default redirect */}
          <Route path="*" element={<Navigate to={defaultPath[role]} replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
