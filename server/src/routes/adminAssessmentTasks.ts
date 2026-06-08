import { Router } from 'express';
import { createAssessmentTask, getTaskProgress, getTaskResult, getAssetAssessments } from '../services/assessmentService';

export const adminAssessmentTasksRouter = Router();

// POST /api/admin/assessment-tasks - Create and start an assessment
adminAssessmentTasksRouter.post('/', async (req, res) => {
  try {
    const { assetId, assetName, type, config } = req.body;

    if (!assetName || !config) {
      res.status(400).json({ error: '请提供资产名称和模型配置' });
      return;
    }

    if (!config.modelType || !config.providerUrl || !config.apiKey || !config.modelName) {
      res.status(400).json({ error: '请完善模型配置信息（类型、接口地址、API Key、模型名称）' });
      return;
    }

    const result = await createAssessmentTask({
      assetId: assetId || undefined,
      assetName: String(assetName),
      type: type === 'checkup' ? 'checkup' : 'enrollment',
      config: {
        modelType: String(config.modelType),
        providerUrl: String(config.providerUrl),
        apiKey: String(config.apiKey),
        modelName: String(config.modelName),
      },
    });

    res.json({ success: true, data: result });
  } catch (err: any) {
    console.error('Create assessment task error:', err);
    res.status(500).json({ error: '创建评估任务失败: ' + (err.message || '未知错误') });
  }
});

// GET /api/admin/assessment-tasks/:id/progress - Poll task progress
adminAssessmentTasksRouter.get('/:id/progress', async (req, res) => {
  try {
    const progress = getTaskProgress(req.params.id);
    if (!progress) {
      res.status(404).json({ error: '任务不存在' });
      return;
    }
    res.json({ success: true, data: progress });
  } catch (err: any) {
    res.status(500).json({ error: '获取进度失败: ' + (err.message || '未知错误') });
  }
});

// GET /api/admin/assessment-tasks/:id - Get task result
adminAssessmentTasksRouter.get('/:id', async (req, res) => {
  try {
    const result = await getTaskResult(req.params.id);
    if (!result) {
      res.status(404).json({ error: '任务不存在' });
      return;
    }
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ error: '获取评估结果失败: ' + (err.message || '未知错误') });
  }
});

// GET /api/admin/assets/:id/assessments - Get assessment history for an asset
adminAssessmentTasksRouter.get('/assets/:id/assessments', async (req, res) => {
  try {
    const history = await getAssetAssessments(req.params.id);
    res.json({ success: true, data: history });
  } catch (err: any) {
    res.status(500).json({ error: '获取评估历史失败: ' + (err.message || '未知错误') });
  }
});
