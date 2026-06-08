import { Router, Request, Response } from 'express';
import { listScanTasks, getScanTaskDetail, createScanTask } from '../services/scanTaskService';

export const adminScanTasksRouter = Router();

// POST /api/admin/scan-tasks - Create and run a scan task
adminScanTasksRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { name, type, targets } = req.body;

    if (!targets || !Array.isArray(targets) || targets.length === 0) {
      res.status(400).json({ error: '请至少添加一个扫描目标' });
      return;
    }

    for (const t of targets) {
      if (!t.ip || !t.ports) {
        res.status(400).json({ error: '每个目标需填写 IP 和端口' });
        return;
      }
    }

    const result = await createScanTask({
      name: name || `SCAN-${Date.now().toString(36).toUpperCase()}`,
      type: type || 'active_scan',
      targets,
    });

    res.json({ success: true, data: result });
  } catch (err: any) {
    console.error('Scan task error:', err);
    res.status(500).json({ error: '创建扫描任务失败: ' + (err.message || '未知错误') });
  }
});

// GET /api/admin/scan-tasks - List all scan tasks
adminScanTasksRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const tasks = await listScanTasks();
    res.json({ success: true, data: tasks });
  } catch (err: any) {
    res.status(500).json({ error: err.message || '获取扫描任务失败' });
  }
});

// GET /api/admin/scan-tasks/:id - Get scan task detail
adminScanTasksRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const detail = await getScanTaskDetail(req.params.id);
    if (!detail) {
      res.status(404).json({ error: '扫描任务不存在' });
      return;
    }
    res.json({ success: true, data: detail });
  } catch (err: any) {
    res.status(500).json({ error: err.message || '获取任务详情失败' });
  }
});
