import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export interface AuthRequest extends Request {
  adminId?: number;
  adminUsername?: string;
  userId?: number;
  userRole?: 'admin' | 'employee';
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const token = (req.cookies as any)?.token || req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    res.status(401).json({ error: '请先登录' });
    return;
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret) as any;
    if (payload.role === 'admin') {
      req.adminId = payload.id;
      req.adminUsername = payload.username;
      req.userRole = 'admin';
    } else if (payload.role === 'employee') {
      req.userId = payload.user_id;
      req.userRole = 'employee';
    } else {
      res.status(401).json({ error: '无效的登录凭证' });
      return;
    }
    next();
  } catch {
    res.status(401).json({ error: '登录已过期，请重新登录' });
  }
}

export function adminOnly(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.userRole !== 'admin') {
    res.status(403).json({ error: '需要管理员权限' });
    return;
  }
  next();
}
