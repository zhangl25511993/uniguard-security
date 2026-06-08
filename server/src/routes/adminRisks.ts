import { Router } from 'express';
import { getRiskStats, getRiskAlerts, getRiskById, handleRiskAlert, runRiskScan } from '../services/riskService';
import { AuthRequest } from '../middleware/auth';

export const riskRouter = Router();

// GET /api/admin/risks/stats
riskRouter.get('/stats', async (_req, res) => {
  try {
    const stats = await getRiskStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to get risk stats' });
  }
});

// GET /api/admin/risks
riskRouter.get('/', async (req, res) => {
  try {
    const { level, status } = req.query;
    const risks = await getRiskAlerts(level as string, status as string);
    res.json(risks);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to get risks' });
  }
});

// GET /api/admin/risks/:id
riskRouter.get('/:id', async (req, res) => {
  try {
    const risk = await getRiskById(req.params.id);
    if (!risk) {
      res.status(404).json({ error: '风险记录不存在' });
      return;
    }
    res.json(risk);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to get risk' });
  }
});

// POST /api/admin/risks/:id/handle
riskRouter.post('/:id/handle', async (req: AuthRequest, res) => {
  try {
    const { action, note } = req.body;
    if (!action || !['freeze', 'limit', 'notify', 'ignore'].includes(action)) {
      res.status(400).json({ error: '无效的处置操作' });
      return;
    }
    const operator = req.adminUsername || 'admin';
    const result = await handleRiskAlert(req.params.id, action, note || '', operator);
    if (!result.success) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to handle risk' });
  }
});

// POST /api/admin/risks/scan
riskRouter.post('/scan', async (_req, res) => {
  try {
    const newAlerts = await runRiskScan();
    res.json({ ok: true, newAlerts, msg: `扫描完成，发现 ${newAlerts} 条新风险` });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Scan failed' });
  }
});
