import { Router } from 'express';
import { runMcpScan } from '../services/mcpScanService';

export const mcpScanRouter = Router();

// POST /api/admin/mcp-scan - Scan an MCP endpoint
mcpScanRouter.post('/', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: '请提供 MCP 端点 URL' });
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      res.status(400).json({ error: 'URL 格式不正确' });
      return;
    }

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      res.status(400).json({ error: '仅支持 HTTP/HTTPS 协议' });
      return;
    }

    const result = await runMcpScan(url);
    res.json({ success: true, data: result });
  } catch (err: any) {
    console.error('MCP scan error:', err);
    res.status(500).json({ error: 'MCP 扫描失败: ' + (err.message || '未知错误') });
  }
});
