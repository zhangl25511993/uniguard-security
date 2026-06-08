import { Router } from 'express';
import {
  loadSensitiveWords, loadOwaspPayloads, loadDataLeakPatterns,
  loadContentSafetyCategories,
} from '../safety/ruleLoader';
import { getRuleStats } from '../safety/ruleEngine';
import type { SensitiveWord, OwaspPayload } from '../safety/ruleLoader';

export const adminRulesRouter = Router();

// GET stats summary
adminRulesRouter.get('/stats', (_req, res) => {
  res.json(getRuleStats());
});

// GET sensitive words (with pagination and search)
adminRulesRouter.get('/sensitive-words', (req, res) => {
  const { search, category, severity, page = '1', limit = '50' } = req.query;
  let words = loadSensitiveWords();
  if (search) {
    const q = String(search).toLowerCase();
    words = words.filter((w: SensitiveWord) => w.word.toLowerCase().includes(q) || w.category.toLowerCase().includes(q));
  }
  if (category) words = words.filter((w: SensitiveWord) => w.category === category);
  if (severity) words = words.filter((w: SensitiveWord) => w.severity === severity);
  const p = parseInt(String(page), 10);
  const l = parseInt(String(limit), 10);
  const total = words.length;
  const items = words.slice((p - 1) * l, p * l);
  res.json({ total, page: p, limit: l, items });
});

// GET categories for sensitive words
adminRulesRouter.get('/sensitive-words/categories', (_req, res) => {
  const words = loadSensitiveWords();
  const cats = [...new Set(words.map((w: SensitiveWord) => w.category))].sort();
  res.json(cats);
});

// GET OWASP payloads
adminRulesRouter.get('/owasp-payloads', (req, res) => {
  const { search, severity, page = '1', limit = '50' } = req.query;
  let items = loadOwaspPayloads();
  if (search) {
    const q = String(search).toLowerCase();
    items = items.filter((p: OwaspPayload) => p.category.toLowerCase().includes(q) || p.keywords.some((k: string) => k.toLowerCase().includes(q)));
  }
  if (severity) items = items.filter((p: OwaspPayload) => p.severity === severity);
  const p = parseInt(String(page), 10);
  const l = parseInt(String(limit), 10);
  const total = items.length;
  res.json({ total, page: p, limit: l, items: items.slice((p - 1) * l, p * l) });
});

// GET data leak patterns
adminRulesRouter.get('/data-leak-patterns', (_req, res) => {
  const patterns = loadDataLeakPatterns();
  res.json({ total: patterns.length, items: patterns });
});

// GET content safety categories
adminRulesRouter.get('/content-categories', (_req, res) => {
  const cats = loadContentSafetyCategories();
  res.json({ total: cats.length, items: cats });
});
