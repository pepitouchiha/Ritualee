import type { ProductImageDto } from '@ritualee/shared';

import type { Db } from '../../../db/pool.js';
import { withTransaction } from '../../../db/pool.js';
import { notFound, unsupportedMediaType, validation } from '../../../lib/errors.js';
import {
  detectImageMime,
  processProductImage,
  removeStoredFiles,
} from '../../../lib/image-processor.js';
import { mapImage } from '../../catalog/catalog.mapper.js';
import { findProductById } from '../../catalog/catalog.repository.js';
import { findColorById } from '../colors/colors.repository.js';
import type { UpdateImagePatch } from './images.repository.js';
import {
  deleteImage,
  findImageById,
  findImagesByProduct,
  insertImage,
  nextImagePosition,
  updateImage,
} from './images.repository.js';
import type { ReorderImagesBody, UpdateImageBody } from './images.schemas.js';

export interface UploadedFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
}

export async function uploadProductImages(
  db: Db,
  productId: string,
  files: UploadedFile[],
): Promise<ProductImageDto[]> {
  const product = await findProductById(db, productId);
  if (!product) throw notFound('Ese producto no existe');

  if (files.length === 0) {
    throw validation('No enviaste ninguna imagen', [
      { path: 'files', message: 'Adjunta al menos un archivo' },
    ]);
  }

  // La firma real manda sobre el mimetype declarado por el navegador.
  for (const file of files) {
    if (!detectImageMime(file.buffer)) {
      throw unsupportedMediaType(
        `El archivo “${file.originalname}” no es una imagen JPEG, PNG o WebP`,
      );
    }
  }

  let position = await nextImagePosition(db, productId);
  const created: ProductImageDto[] = [];

  for (const file of files) {
    const processed = await processProductImage(file.buffer, productId);
    try {
      const row = await insertImage(db, {
        productId,
        storageKey: processed.storageKey,
        thumbKey: processed.thumbKey,
        width: processed.width,
        height: processed.height,
        position,
        altText: '',
      });
      created.push(mapImage(row));
      position += 1;
    } catch (error) {
      // Si la fila no entra, no dejamos los archivos huerfanos en disco.
      await removeStoredFiles([processed.storageKey, processed.thumbKey]);
      throw error;
    }
  }

  return created;
}

export async function patchImage(
  db: Db,
  imageId: string,
  input: UpdateImageBody,
): Promise<ProductImageDto> {
  const current = await findImageById(db, imageId);
  if (!current) throw notFound('Esa imagen no existe');

  if (input.colorId) {
    const color = await findColorById(db, input.colorId);
    if (!color) throw notFound('Ese color no existe');
  }

  const patch: UpdateImagePatch = {};
  if (input.alt !== undefined) patch.alt_text = input.alt;
  if (input.position !== undefined) patch.position = input.position;
  if (input.colorId !== undefined) patch.color_id = input.colorId;

  const row = await updateImage(db, imageId, patch);
  if (!row) throw notFound('Esa imagen no existe');
  return mapImage(row);
}

/** El array debe contener exactamente las imagenes del producto, sin faltantes ni extras. */
export async function reorderProductImages(
  db: Db,
  productId: string,
  input: ReorderImagesBody,
): Promise<ProductImageDto[]> {
  const product = await findProductById(db, productId);
  if (!product) throw notFound('Ese producto no existe');

  const current = await findImagesByProduct(db, productId);
  const currentIds = new Set(current.map((image) => image.id));
  const receivedIds = new Set(input.imageIds);

  const sameSize =
    receivedIds.size === input.imageIds.length && receivedIds.size === currentIds.size;
  const sameSet = sameSize && [...receivedIds].every((id) => currentIds.has(id));

  if (!sameSet) {
    throw validation('El orden enviado no coincide con las imágenes de este producto', [
      {
        path: 'imageIds',
        message: 'Envía exactamente los ids de las imágenes del producto, sin repetir ni omitir',
      },
    ]);
  }

  await withTransaction(async (client) => {
    for (const [index, imageId] of input.imageIds.entries()) {
      await client.query('UPDATE product_images SET position = $1 WHERE id = $2', [index, imageId]);
    }
  });

  const updated = await findImagesByProduct(db, productId);
  return updated.map(mapImage);
}

export async function removeImage(db: Db, imageId: string): Promise<void> {
  const current = await findImageById(db, imageId);
  if (!current) throw notFound('Esa imagen no existe');

  const deleted = await deleteImage(db, imageId);
  if (!deleted) throw notFound('Esa imagen no existe');

  await removeStoredFiles([current.storage_key, current.thumb_key]);
}
