import { Router } from 'express';
import { ProxyRequest } from '../middleware/proxyAuth';
import { decrypt } from '../config';
import { recordUsage } from '../services/usageService';

export const llmProxyHandler = Router();

llmProxyHandler.post('/chat/completions', async (req: ProxyRequest, res) => {
  const providerUrl = (req as any).providerUrl as string;
  const apiKeyEnc = (req as any).apiKeyEnc as string;
  const apiKey = decrypt(apiKeyEnc);
  const isStream = req.body?.stream === true;
  const targetUrl = providerUrl.replace(/\/$/, '') + '/v1/chat/completions';

  try {
    const upstreamRes = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(req.body),
    });

    if (!upstreamRes.ok) {
      const errText = await upstreamRes.text().catch(() => '');
      res.status(upstreamRes.status === 429 ? 503 : 502).json({
        error: upstreamRes.status === 429 ? 'Upstream rate limited' : 'Upstream error',
        upstream_status: upstreamRes.status,
      });
      return;
    }

    if (isStream && upstreamRes.body) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      let fullBody = '';
      const reader = (upstreamRes.body as any).getReader();
      const decoder = new TextDecoder();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          fullBody += chunk;
          res.write(value);
        }
      } finally {
        reader.releaseLock();
      }
      res.end();

      // Parse usage from last chunk
      const tokens = parseStreamUsage(fullBody);
      if (tokens) {
        recordUsage(req.smallKeyId!, req.smallKeyUserId!, req.modelName || 'unknown', tokens.prompt, tokens.completion).catch(() => {});
      }
    } else {
      const data = await upstreamRes.json() as any;
      const usage = data?.usage;
      if (usage) {
        recordUsage(req.smallKeyId!, req.smallKeyUserId!, req.modelName || 'unknown', usage.prompt_tokens || 0, usage.completion_tokens || 0).catch(() => {});
      }
      res.json(data);
    }
  } catch (err: any) {
    res.status(502).json({ error: 'Proxy error: ' + (err.message || 'unknown') });
  }
});

function parseStreamUsage(body: string): { prompt: number; completion: number } | null {
  const lines = body.split('\n');
  let lastData = '';
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].startsWith('data: ') && lines[i] !== 'data: [DONE]') {
      lastData = lines[i].slice(6);
      break;
    }
  }
  try {
    const parsed = JSON.parse(lastData);
    if (parsed?.usage) {
      return {
        prompt: parsed.usage.prompt_tokens || 0,
        completion: parsed.usage.completion_tokens || 0,
      };
    }
  } catch {}
  return null;
}
