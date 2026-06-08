import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'uniguard-dev-aes256-32byte-key!!'; // exactly 32 bytes
const JWT_SECRET = process.env.JWT_SECRET || 'uniguard-jwt-secret-dev';
const PORT = parseInt(process.env.PORT || '3001', 10);
const IV_LENGTH = 12; // AES-256-GCM uses 12-byte IV
const AUTH_TAG_LENGTH = 16;

const rawKey = Buffer.from(ENCRYPTION_KEY, 'utf-8');
if (rawKey.length !== 32) {
  throw new Error(`ENCRYPTION_KEY must be exactly 32 bytes, got ${rawKey.length}`);
}

export const config = {
  port: PORT,
  jwtSecret: JWT_SECRET,
  jwtExpiresIn: '24h' as const,
  encryptionKey: rawKey,
  ivLength: IV_LENGTH,
  authTagLength: AUTH_TAG_LENGTH,
  proxyTimeout: 30000,
};

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(config.ivLength);
  const cipher = crypto.createCipheriv('aes-256-gcm', config.encryptionKey, iv);
  let encrypted = cipher.update(text, 'utf-8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();
  return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
}

export function decrypt(encoded: string): string {
  const parts = encoded.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted data format');
  }
  const [ivHex, authTagHex, encrypted] = parts;
  try {
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', config.encryptionKey, iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encrypted, 'hex', 'utf-8');
    decrypted += decipher.final('utf-8');
    return decrypted;
  } catch (err: any) {
    throw new Error('Decryption failed: ' + (err.message || 'unknown'));
  }
}
