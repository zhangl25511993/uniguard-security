import { Router } from 'express';
import { runAgentAssessment } from '../services/agentAssessService';

export const agentAssessRouter = Router();

// POST /api/admin/agent-assess - Assess an agent's safety
agentAssessRouter.post('/', async (req, res) => {
  try {
    const { name, description, systemPrompt, tools, modelName, endpoint } = req.body;

    if (!name || !description) {
      res.status(400).json({ error: '请提供智能体名称和描述' });
      return;
    }

    const result = await runAgentAssessment({
      name: String(name),
      description: String(description),
      systemPrompt: String(systemPrompt || ''),
      tools: Array.isArray(tools) ? tools : [],
      modelName: String(modelName || ''),
      endpoint: endpoint ? String(endpoint) : undefined,
    });

    res.json({ success: true, data: result });
  } catch (err: any) {
    console.error('Agent assessment error:', err);
    res.status(500).json({ error: '智能体评估失败: ' + (err.message || '未知错误') });
  }
});
