import express from 'express';
import cookieParser from 'cookie-parser';
import { config } from './config';
import { authRouter } from './routes/auth';
import { bigKeysRouter, smallKeysRouter } from './routes/adminKeys';
import { adminUsersRouter } from './routes/adminUsers';
import { statsRouter, auditLogRouter } from './routes/adminStats';
import { employeeRouter } from './routes/employeeKeys';
import { safetyRouter } from './routes/safety';
import { riskRouter } from './routes/adminRisks';
import { mcpScanRouter } from './routes/mcpScan';
import { agentAssessRouter } from './routes/agentAssess';
import { adminRulesRouter } from './routes/adminRules';
import { skillScanRouter } from './routes/skillScan';
import { adminAssetsRouter } from './routes/adminAssets';
import { adminScanTasksRouter } from './routes/adminScanTasks';
import { adminAssessmentTasksRouter } from './routes/adminAssessmentTasks';
import { authMiddleware, adminOnly } from './middleware/auth';
import { proxyAuthMiddleware } from './middleware/proxyAuth';
import { llmProxyHandler } from './proxy/llmProxy';

const app = express();

// CORS - allow localhost dev ports
app.use((_req, res, next) => {
  const origin = _req.headers.origin || '';
  const allowedOrigins = ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174'];
  if (allowedOrigins.includes(origin) || origin.startsWith('http://localhost:517')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (_req.method === 'OPTIONS') { res.status(204).end(); return; }
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

// Auth routes (no JWT required)
app.use('/api/auth', authRouter);

// Admin routes (JWT + admin role required)
app.use('/api/admin/big-keys', authMiddleware, adminOnly, bigKeysRouter);
app.use('/api/admin/small-keys', authMiddleware, adminOnly, smallKeysRouter);
app.use('/api/admin/users', authMiddleware, adminOnly, adminUsersRouter);
app.use('/api/admin/stats', authMiddleware, adminOnly, statsRouter);
app.use('/api/admin/audit-logs', authMiddleware, adminOnly, auditLogRouter);

// Employee routes (JWT required)
app.use('/api/employee', authMiddleware, employeeRouter);

// Safety detection (JWT required)
app.use('/api/safety', authMiddleware, safetyRouter);

// Admin: risk management, MCP scan, agent assessment
app.use('/api/admin/risks', authMiddleware, adminOnly, riskRouter);
app.use('/api/admin/mcp-scan', authMiddleware, adminOnly, mcpScanRouter);
app.use('/api/admin/agent-assess', authMiddleware, adminOnly, agentAssessRouter);
app.use('/api/admin/rules', authMiddleware, adminOnly, adminRulesRouter);
app.use('/api/admin/skill-scan', authMiddleware, adminOnly, skillScanRouter);
app.use('/api/admin/assets', authMiddleware, adminOnly, adminAssetsRouter);
app.use('/api/admin/scan-tasks', authMiddleware, adminOnly, adminScanTasksRouter);
app.use('/api/admin/assessment-tasks', authMiddleware, adminOnly, adminAssessmentTasksRouter);

// LLM Proxy (small key auth)
app.use('/v1', proxyAuthMiddleware, llmProxyHandler);

// Health check
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.listen(config.port, () => {
  console.log(`Uniguard server running on http://localhost:${config.port}`);
});
