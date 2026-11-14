import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export const ROOT_DIR = process.cwd();
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const PRIVATE_STORAGE_DIR = path.join(ROOT_DIR, 'storage', 'private');
export const PRIVATE_IMAGES_DIR = path.join(PRIVATE_STORAGE_DIR, 'images');
export const PRIVATE_PDFS_DIR = path.join(PRIVATE_STORAGE_DIR, 'pdfs');
export const PRIVATE_CAD_DIR = path.join(PRIVATE_STORAGE_DIR, 'cad');
export const PUBLIC_THUMBS_DIR = path.join(ROOT_DIR, 'storage', 'public', 'thumbs');

export const FILE_LIMITS = {
  IMAGE_MAX_BYTES: 10 * 1024 * 1024, // 10 MB
  PDF_MAX_BYTES: 25 * 1024 * 1024, // 25 MB
  CAD_MAX_BYTES: 50 * 1024 * 1024, // 50 MB
};

export function ensureStorageDirectories() {
  for (const dir of [
    DATA_DIR,
    PRIVATE_STORAGE_DIR,
    PRIVATE_IMAGES_DIR,
    PRIVATE_PDFS_DIR,
    PRIVATE_CAD_DIR,
    PUBLIC_THUMBS_DIR,
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function getDownloadSecret(): string {
  return process.env.DOWNLOAD_SIGNING_SECRET || 'sky-design-dev-download-signing-secret-2026';
}

export interface SignedDownloadPayload {
  userId: number;
  planId: number;
  fileType: 'image' | 'pdf' | 'cad';
  exp: number;
  nonce: string;
}

/**
 * Generates a short-lived HMAC-SHA256 signed download token (expires in 90 seconds).
 */
export function signDownloadToken(payload: Omit<SignedDownloadPayload, 'exp' | 'nonce'>, ttlSeconds = 90): string {
  const fullPayload: SignedDownloadPayload = {
    ...payload,
    exp: Date.now() + ttlSeconds * 1000,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getDownloadSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

/**
 * Verifies HMAC signature and expiry of a download token.
 */
export function verifyDownloadToken(token: string): SignedDownloadPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', getDownloadSecret()).update(encoded).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedDownloadPayload;
    if (!payload || typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Processes an uploaded or seeded image buffer:
 * - Saves full-res source privately in storage/private/images/
 * - Auto-generates optimized WebP preview (1400px) and thumbnail (640px) in storage/public/thumbs/
 */
export async function processAndStoreImage(
  sourceBuffer: Buffer,
  slugPrefix: string,
  index: number
): Promise<{
  privatePath: string;
  thumbUrl: string;
  webpUrl: string;
  sizeBytes: number;
}> {
  ensureStorageDirectories();
  const id = `${slugPrefix}-${index}-${crypto.randomBytes(4).toString('hex')}`;
  const privateFilename = `${id}.jpg`;
  const thumbFilename = `${id}-thumb.webp`;
  const webpFilename = `${id}-preview.webp`;

  const privateFullPath = path.join(PRIVATE_IMAGES_DIR, privateFilename);
  const thumbFullPath = path.join(PUBLIC_THUMBS_DIR, thumbFilename);
  const webpFullPath = path.join(PUBLIC_THUMBS_DIR, webpFilename);

  const highResBuffer = await sharp(sourceBuffer)
    .rotate()
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer();

  fs.writeFileSync(privateFullPath, highResBuffer);

  await sharp(sourceBuffer)
    .rotate()
    .resize({ width: 640, height: 480, fit: 'cover' })
    .webp({ quality: 82 })
    .toFile(thumbFullPath);

  await sharp(sourceBuffer)
    .rotate()
    .resize({ width: 1440, withoutEnlargement: true })
    .webp({ quality: 86 })
    .toFile(webpFullPath);

  return {
    privatePath: path.relative(ROOT_DIR, privateFullPath),
    thumbUrl: `/media/thumbs/${thumbFilename}`,
    webpUrl: `/media/thumbs/${webpFilename}`,
    sizeBytes: highResBuffer.byteLength,
  };
}

export function storePrivateDocument(
  buffer: Buffer,
  type: 'pdf' | 'cad',
  slugPrefix: string,
  originalName: string
): { privatePath: string; sizeBytes: number } {
  ensureStorageDirectories();
  const ext = path.extname(originalName).toLowerCase() || (type === 'pdf' ? '.pdf' : '.dxf');
  const safeBase = slugPrefix.replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
  const filename = `${safeBase}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const targetDir = type === 'pdf' ? PRIVATE_PDFS_DIR : PRIVATE_CAD_DIR;
  const fullPath = path.join(targetDir, filename);
  fs.writeFileSync(fullPath, buffer);
  return {
    privatePath: path.relative(ROOT_DIR, fullPath),
    sizeBytes: buffer.byteLength,
  };
}

export function resolvePrivateFile(relativePath: string): string | null {
  const resolved = path.resolve(ROOT_DIR, relativePath);
  if (!resolved.startsWith(path.resolve(PRIVATE_STORAGE_DIR))) {
    return null;
  }
  if (!fs.existsSync(resolved)) return null;
  return resolved;
}
