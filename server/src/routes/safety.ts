import { Router, Request, Response } from 'express';
import { runSafetyPipeline } from '../safety/safetyPipeline';
import { isModelAvailable } from '../safety/modelClient';
import { runRuleCheck } from '../safety/ruleEngine';
import { getEmbeddingStats } from '../safety/embeddingService';

const router = Router();

// POST /api/safety/check - Check content safety (input + optional output)
router.post('/check', async (req: Request, res: Response) => {
  try {
    const { input, output, forceModelCheck } = req.body;

    if (!input && !output) {
      res.status(400).json({ error: '请提供 input 或 output 内容' });
      return;
    }

    const result = await runSafetyPipeline(
      input || '',
      output || undefined,
      { forceModelCheck: forceModelCheck === true }
    );

    res.json({
      success: true,
      data: {
        input: result.inputResult,
        output: result.outputResult || null,
        bidirectional: !!(result.inputResult && result.outputResult),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('Safety check error:', err);
    res.status(500).json({ error: '安全检测失败: ' + (err.message || '未知错误') });
  }
});

// POST /api/safety/check-input - Quick input-only check
router.post('/check-input', async (req: Request, res: Response) => {
  try {
    const { content } = req.body;
    if (!content) {
      res.status(400).json({ error: '请提供检测内容' });
      return;
    }

    const ruleResult = runRuleCheck(content);
    res.json({
      success: true,
      data: ruleResult,
      method: 'rule_engine',
    });
  } catch (err: any) {
    res.status(500).json({ error: '规则检测失败: ' + (err.message || '未知错误') });
  }
});

// GET /api/safety/health - Check safety module health
router.get('/health', async (_req: Request, res: Response) => {
  try {
    const modelAvailable = await isModelAvailable();
    const l2Stats = getEmbeddingStats();
    res.json({
      ok: true,
      l1: { status: 'running', stats: runRuleCheck('test').method },
      l2: l2Stats,
      l3: {
        modelAvailable,
        modelName: process.env.SAFETY_MODEL || 'qwen3guard:0.6b',
        ollamaUrl: process.env.OLLAMA_URL || 'http://localhost:11434',
      },
    });
  } catch (err: any) {
    res.json({
      ok: true,
      l1: { status: 'running' },
      l2: { error: err.message },
      l3: { modelAvailable: false, error: err.message },
    });
  }
});

// POST /api/safety/batch-check - Batch safety check for multiple items
router.post('/batch-check', async (req: Request, res: Response) => {
  try {
    const { items } = req.body as { items: Array<{ id?: string; input?: string; output?: string }> };
    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: '请提供待检测项列表' });
      return;
    }

    if (items.length > 50) {
      res.status(400).json({ error: '批量检测最多支持50项' });
      return;
    }

    const results = await Promise.all(
      items.map(async (item) => {
        const result = await runSafetyPipeline(item.input || '', item.output || undefined);
        return { id: item.id || null, ...result };
      })
    );

    res.json({ success: true, data: results, total: results.length });
  } catch (err: any) {
    res.status(500).json({ error: '批量检测失败: ' + (err.message || '未知错误') });
  }
});

export const safetyRouter = router;
