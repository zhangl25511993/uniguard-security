import { Router, Request, Response } from 'express';
import { listAssets, getAsset, createAsset, updateAsset, deleteAsset } from '../services/assetService';

export const adminAssetsRouter = Router();

// GET /api/admin/assets
adminAssetsRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const { search, type, status, risk } = _req.query as Record<string, string>;
    const assets = await listAssets({ search, type, status, risk });
    res.json({ success: true, data: assets });
  } catch (err: any) {
    res.status(500).json({ error: err.message || '获取资产列表失败' });
  }
});

// GET /api/admin/assets/:id
adminAssetsRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const asset = await getAsset(req.params.id);
    if (!asset) {
      res.status(404).json({ error: '资产不存在' });
      return;
    }
    res.json({ success: true, data: asset });
  } catch (err: any) {
    res.status(500).json({ error: err.message || '获取资产失败' });
  }
});

// POST /api/admin/assets
adminAssetsRouter.post('/', async (req: Request, res: Response) => {
  try {
    const asset = await createAsset(req.body);
    res.json({ success: true, data: asset });
  } catch (err: any) {
    res.status(500).json({ error: err.message || '创建资产失败' });
  }
});

// PUT /api/admin/assets/:id
adminAssetsRouter.put('/:id', async (req: Request, res: Response) => {
  try {
    const updated = await updateAsset(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ error: '资产不存在' });
      return;
    }
    res.json({ success: true, data: { id: req.params.id, ...req.body } });
  } catch (err: any) {
    res.status(500).json({ error: err.message || '更新资产失败' });
  }
});

// DELETE /api/admin/assets/:id
adminAssetsRouter.delete('/:id', async (req: Request, res: Response) => {
  try {
    const deleted = await deleteAsset(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: '资产不存在' });
      return;
    }
    res.json({ success: true, message: '资产已删除' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || '删除资产失败' });
  }
});
