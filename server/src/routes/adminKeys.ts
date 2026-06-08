import { Router } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as keyService from '../services/keyService';
import { addAuditLog } from '../services/usageService';

export const bigKeysRouter = Router();
export const smallKeysRouter = Router();

// ========== Big Key routes ==========

// Big Keys list
bigKeysRouter.get('/', async (req: AuthRequest, res) => {
  try {
    const keys = await keyService.getAllBigKeys();
    res.json(keys);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Create Big Key
bigKeysRouter.post('/', async (req: AuthRequest, res) => {
  try {
    const { model_name, provider_url, api_key, daily_quota } = req.body;
    if (!model_name || !provider_url || !api_key) {
      res.status(400).json({ error: '缺少必填字段' }); return;
    }
    const bk = await keyService.createBigKey(model_name, provider_url, api_key, daily_quota || 1000000);
    await addAuditLog(req.adminUsername!, '添加大Key', model_name, `添加模型 ${model_name} 的大 Key`);
    res.status(201).json(bk);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Update Big Key
bigKeysRouter.put('/:id', async (req: AuthRequest, res) => {
  try {
    await keyService.updateBigKey(parseInt(req.params.id), req.body);
    await addAuditLog(req.adminUsername!, '修改大Key', `ID:${req.params.id}`, '修改大 Key 配置');
    res.json({ ok: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Delete Big Key
bigKeysRouter.delete('/:id', async (req: AuthRequest, res) => {
  try {
    await keyService.deleteBigKey(parseInt(req.params.id));
    await addAuditLog(req.adminUsername!, '删除大Key', `ID:${req.params.id}`, '删除大 Key');
    res.json({ ok: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// ========== Small Key routes ==========

// Small Keys list
smallKeysRouter.get('/list', async (req: AuthRequest, res) => {
  try {
    const keys = await keyService.getAllSmallKeys();
    res.json(keys);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Distribute Small Keys
smallKeysRouter.post('/distribute', async (req: AuthRequest, res) => {
  try {
    const { big_key_id, user_ids, daily_quota, expire_days } = req.body;
    if (!big_key_id || !user_ids || user_ids.length === 0) {
      res.status(400).json({ error: '缺少必填字段' }); return;
    }
    const results = await keyService.distributeSmallKeys(big_key_id, user_ids, daily_quota || 100000, expire_days || 90);
    await addAuditLog(req.adminUsername!, '分发小Key', `${user_ids.length}人`, `为 ${user_ids.length} 名员工分发小 Key`);
    res.status(201).json(results);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Freeze Small Key
smallKeysRouter.post('/:id/freeze', async (req: AuthRequest, res) => {
  try {
    await keyService.setSmallKeyStatus(parseInt(req.params.id), 'frozen');
    await addAuditLog(req.adminUsername!, '冻结小Key', `ID:${req.params.id}`, '冻结小 Key');
    res.json({ ok: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Unfreeze Small Key
smallKeysRouter.post('/:id/unfreeze', async (req: AuthRequest, res) => {
  try {
    await keyService.setSmallKeyStatus(parseInt(req.params.id), 'active');
    await addAuditLog(req.adminUsername!, '解冻小Key', `ID:${req.params.id}`, '解冻小 Key');
    res.json({ ok: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Revoke Small Key
smallKeysRouter.delete('/:id', async (req: AuthRequest, res) => {
  try {
    await keyService.deleteSmallKey(parseInt(req.params.id));
    await addAuditLog(req.adminUsername!, '吊销小Key', `ID:${req.params.id}`, '吊销小 Key');
    res.json({ ok: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});
