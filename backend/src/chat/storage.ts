import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { diskStorage } from 'multer';

export const UPLOAD_DIR =
  process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads');
export const MAX_FILES_PER_MESSAGE = 10;
export const MAX_FILE_SIZE = 20 * 1024 * 1024;

export const INLINE_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

mkdirSync(UPLOAD_DIR, { recursive: true });

export const uploadStorage = diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    cb(null, `${randomUUID()}${extname(file.originalname).slice(0, 16)}`);
  },
});

export function decodeOriginalName(name: string): string {
  return Buffer.from(name, 'latin1').toString('utf8');
}

export function storedPath(storedName: string): string {
  return join(UPLOAD_DIR, storedName);
}

export async function removeStoredFiles(names: string[]): Promise<void> {
  await Promise.all(
    names.map((name) => unlink(storedPath(name)).catch(() => undefined)),
  );
}
