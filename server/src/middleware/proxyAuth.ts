import { Request, Response, NextFunction } from 'express';
import { getSmallKeyByPrefix } from '../services/keyService';
import { checkQuota } from '../services/quotaService';

export interface ProxyRequest extends Request {
  smallKeyId?: number;
  smallKeyUserId?: number;
  modelName?: string;
}

export async function proxyAuthMiddleware(req: ProxyRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '缺少 API Key' });
    return;
  }
  const keyPrefix = authHeader.replace('Bearer ', '');
  const smallKey = await getSmallKeyByPrefix(keyPrefix);
  if (!smallKey) {
    res.status(401).json({ error: 'Invalid API key' });
    return;
  }
  if (smallKey.status === 'expired' || new Date(smallKey.expire_date) < new Date()) {
    res.status(403).json({ error: 'Key expired' });
    return;
  }
  if (smallKey.status === 'frozen') {
    res.status(403).json({ error: 'Key frozen' });
    return;
  }
  const quota = await checkQuota(smallKey.id, smallKey.daily_quota);
  if (!quota.allowed) {
    res.status(429).json({
      error: 'Quota exceeded',
      daily_quota: smallKey.daily_quota,
      used: quota.used,
    });
    return;
  }
  req.smallKeyId = smallKey.id;
  req.smallKeyUserId = smallKey.user_id;
  req.modelName = (smallKey as any).model_name;
  (req as any).providerUrl = (smallKey as any).provider_url;
  (req as any).apiKeyEnc = (smallKey as any).api_key_enc;
  next();
}
