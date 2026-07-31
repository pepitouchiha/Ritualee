import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { env } from '../config/env.js';
import { logger } from './logger.js';

export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const MAX_LONG_SIDE = 2000;
export const THUMB_LONG_SIDE = 600;

/**
 * Detecta el tipo real por la firma del archivo, no por el header declarado:
 * un `.txt` renombrado a `.png` no debe pasar.
 */
export function detectImageMime(buffer: Buffer): AllowedMimeType | null {
  if (buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';

  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.every((byte, index) => buffer[index] === byte)) return 'image/png';

  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }

  return null;
}

export interface ProcessedImage {
  storageKey: string;
  thumbKey: string;
  width: number;
  height: number;
}

/**
 * Genera dos derivados WebP y descarta el original subido:
 * - principal: lado mayor <= 2000 px, calidad 82
 * - thumb: lado mayor <= 600 px, calidad 80
 */
export async function processProductImage(
  buffer: Buffer,
  productId: string,
): Promise<ProcessedImage> {
  const base = randomUUID();
  const relativeDir = path.posix.join('products', productId);
  const storageKey = path.posix.join(relativeDir, `${base}.webp`);
  const thumbKey = path.posix.join(relativeDir, `${base}-thumb.webp`);

  const absoluteDir = path.join(env.uploadDir, 'products', productId);
  await mkdir(absoluteDir, { recursive: true });

  const main = await sharp(buffer)
    .rotate() // respeta la orientacion EXIF antes de redimensionar
    .resize({
      width: MAX_LONG_SIDE,
      height: MAX_LONG_SIDE,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const thumb = await sharp(buffer)
    .rotate()
    .resize({
      width: THUMB_LONG_SIDE,
      height: THUMB_LONG_SIDE,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 80 })
    .toBuffer();

  await writeFile(path.join(env.uploadDir, storageKey), main.data);
  await writeFile(path.join(env.uploadDir, thumbKey), thumb);

  return {
    storageKey,
    thumbKey,
    width: main.info.width,
    height: main.info.height,
  };
}

/**
 * Borrado best-effort de archivos en disco: si falla, se loguea y se sigue.
 * La fuente de verdad es la base de datos, no el sistema de archivos.
 */
export async function removeStoredFiles(keys: Array<string | null | undefined>): Promise<void> {
  for (const key of keys) {
    if (!key) continue;
    try {
      await unlink(path.join(env.uploadDir, key));
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') continue;
      logger.warn('No se pudo borrar un archivo de imagen', { key, error });
    }
  }
}
