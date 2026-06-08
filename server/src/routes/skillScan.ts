import { Router, Request, Response } from 'express';
import multer from 'multer';
import AdmZip from 'adm-zip';
import { runRuleCheck } from '../safety/ruleEngine';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/zip', 'application/x-zip-compressed',
      'application/x-tar', 'application/gzip',
      'application/octet-stream',
    ];
    const ext = file.originalname.toLowerCase();
    if (ext.endsWith('.zip') || ext.endsWith('.tar') || ext.endsWith('.gz') || ext.endsWith('.tgz') || ext.endsWith('.skill')) {
      cb(null, true);
    } else if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`不支持的文件格式: ${file.originalname}。支持 .zip / .tar / .gz / .skill`));
    }
  },
});

export const skillScanRouter = Router();

interface FileScanResult {
  filename: string;
  size: number;
  safe: boolean;
  score: number;
  triggers: string[];
  reason: string;
}

// POST /api/admin/skill-scan - Upload and scan a skill package
skillScanRouter.post('/', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: '请上传 Skill 包文件（.zip / .tar / .gz）' });
      return;
    }

    const { buffer, originalname, size: fileSize } = req.file;
    const extracted: Map<string, string> = new Map();

    // Extract archive
    try {
      const zip = new AdmZip(buffer);
      const entries = zip.getEntries();
      for (const entry of entries) {
        if (entry.isDirectory) continue;
        const name = entry.entryName;
        const content = entry.getData().toString('utf-8');
        // Only scan text-based files, skip binaries
        if (isTextFile(name) && content.length > 0) {
          extracted.set(name, content);
        }
      }
    } catch {
      res.status(400).json({ error: '无法解压 Skill 包，请确认文件格式正确' });
      return;
    }

    if (extracted.size === 0) {
      res.json({
        success: true,
        data: {
          filename: originalname,
          packageSize: fileSize,
          filesScanned: 0,
          results: [] as FileScanResult[],
          summary: { safe: true, score: 0, totalFiles: 0, flaggedFiles: 0 },
          message: 'Skill 包中未发现可扫描的文本文件',
        },
      });
      return;
    }

    // Scan each file with L1 rule engine
    const results: FileScanResult[] = [];
    let totalScore = 0;
    let flaggedCount = 0;

    for (const [filename, content] of extracted) {
      const check = runRuleCheck(content);
      results.push({
        filename,
        size: content.length,
        safe: check.safe,
        score: check.score,
        triggers: check.triggers,
        reason: check.reason,
      });
      totalScore = Math.max(totalScore, check.score);
      if (!check.safe) flaggedCount++;
    }

    // Sort by score descending (most risky first)
    results.sort((a, b) => b.score - a.score);

    res.json({
      success: true,
      data: {
        filename: originalname,
        packageSize: fileSize,
        filesScanned: results.length,
        results,
        summary: {
          safe: totalScore < 20,
          score: totalScore,
          totalFiles: results.length,
          flaggedFiles: flaggedCount,
        },
      },
    });
  } catch (err: any) {
    console.error('Skill scan error:', err);
    res.status(500).json({ error: 'Skill 扫描失败: ' + (err.message || '未知错误') });
  }
});

function isTextFile(filename: string): boolean {
  const ext = filename.toLowerCase().split('.').pop() || '';
  const textExts = [
    'txt', 'md', 'json', 'yaml', 'yml', 'xml', 'html', 'htm',
    'js', 'ts', 'jsx', 'tsx', 'py', 'go', 'rs', 'java', 'c', 'cpp', 'h',
    'css', 'scss', 'less', 'toml', 'ini', 'cfg', 'conf', 'env',
    'sh', 'bash', 'bat', 'ps1', 'sql', 'graphql', 'proto',
    'csv', 'log', 'skill', 'manifest', 'readme', 'license',
  ];
  return textExts.includes(ext) || !ext || ext.length > 5;
}
