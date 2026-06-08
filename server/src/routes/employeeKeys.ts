import { Router } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getSmallKeysByUserId } from '../services/keyService';
import { getUsageByUserId } from '../services/usageService';

export const employeeRouter = Router();

employeeRouter.get('/keys', async (req: AuthRequest, res) => {
  try {
    const userId = req.userId;
    if (!userId) { res.status(400).json({ error: '未登录' }); return; }
    const keys = await getSmallKeysByUserId(userId);
    res.json(keys);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

employeeRouter.get('/usage', async (req: AuthRequest, res) => {
  try {
    const userId = req.userId;
    if (!userId) { res.status(400).json({ error: '未登录' }); return; }
    const records = await getUsageByUserId(userId);
    res.json(records);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});
