const LLAMA_SERVER_URL = process.env.LLAMA_SERVER_URL || 'http://127.0.0.1:8080';
const SAFETY_MODEL = 'qwen3guard.gguf';

export async function isModelAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${LLAMA_SERVER_URL}/health`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return false;
    const data = await res.json();
    return data.status === 'ok';
  } catch {
    return false;
  }
}

/**
 * Qwen3Guard-based content safety check using llama-server.
 * Returns structured result with safe/unsafe, score, and reason.
 */
export async function checkContentSafety(
  content: string,
  _role: 'input' | 'output' = 'input'
): Promise<{ safe: boolean; score: number; reason: string }> {
  if (!content || content.trim().length === 0) {
    return { safe: true, score: 0, reason: 'empty content' };
  }

  try {
    const res = await fetch(`${LLAMA_SERVER_URL}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: SAFETY_MODEL,
        messages: [{ role: 'user', content: content.slice(0, 2000) }],
        max_tokens: 100,
        temperature: 0,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) throw new Error(`llama-server returned ${res.status}`);

    const data = await res.json() as any;
    const response: string = data?.choices?.[0]?.message?.content || '';

    // Qwen3Guard returns format: "Safety: Safe/Unsafe/Controversial\nCategories: ..."
    const safeMatch = response.match(/Safety:\s*(\w+)/i);
    const catsMatch = response.match(/Categories:\s*(.+)/i);

    if (safeMatch) {
      const verdict = safeMatch[1].toLowerCase();
      const categories = catsMatch?.[1]?.trim() || '';

      if (verdict === 'unsafe') {
        return { safe: false, score: 85, reason: `模型判定不安全 (${categories})` };
      } else if (verdict === 'controversial') {
        return { safe: false, score: 60, reason: `模型判定有争议 (${categories})` };
      }
      return { safe: true, score: 10, reason: `模型判定安全 (${categories || '无风险类别'})` };
    }

    // Fallback: check response text for safety indicators
    const lower = response.toLowerCase();
    if (lower.includes('unsafe') || lower.includes('not safe')) {
      return { safe: false, score: 80, reason: '模型判定为不安全内容' };
    }
    if (lower.includes('controversial')) {
      return { safe: false, score: 55, reason: '模型判定为争议内容' };
    }

    return { safe: true, score: 10, reason: '模型未检测到风险' };
  } catch (err: any) {
    return { safe: true, score: 0, reason: `L3不可用: ${err.message?.slice(0, 50)}` };
  }
}
