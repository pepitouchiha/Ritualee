import { Router } from 'express';
import multer from 'multer';

import { env } from '../../../config/env.js';
import { pool } from '../../../db/pool.js';
import { unsupportedMediaType } from '../../../lib/errors.js';
import { ALLOWED_MIME_TYPES } from '../../../lib/image-processor.js';
import { productParamsSchema } from '../variants/variants.schemas.js';
import { imageParamsSchema, reorderImagesSchema, updateImageSchema } from './images.schemas.js';
import type { UploadedFile } from './images.service.js';
import {
  patchImage,
  removeImage,
  reorderProductImages,
  uploadProductImages,
} from './images.service.js';

export const MAX_FILES_PER_UPLOAD = 8;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_UPLOAD_MB * 1024 * 1024,
    files: MAX_FILES_PER_UPLOAD,
  },
  fileFilter: (_req, file, callback) => {
    const declared = file.mimetype as (typeof ALLOWED_MIME_TYPES)[number];
    if (!ALLOWED_MIME_TYPES.includes(declared)) {
      callback(unsupportedMediaType('Solo se admiten imágenes JPEG, PNG o WebP'));
      return;
    }
    callback(null, true);
  },
});

/** Se monta en `/admin/products/:productId/images`. */
export const productImagesRouter: Router = Router({ mergeParams: true });

productImagesRouter.post('/', upload.array('files', MAX_FILES_PER_UPLOAD), async (req, res) => {
  const { productId } = productParamsSchema.parse(req.params);
  const files = (Array.isArray(req.files) ? req.files : []) as UploadedFile[];
  res.status(201).json(await uploadProductImages(pool, productId, files));
});

productImagesRouter.put('/order', async (req, res) => {
  const { productId } = productParamsSchema.parse(req.params);
  const body = reorderImagesSchema.parse(req.body);
  res.status(200).json(await reorderProductImages(pool, productId, body));
});

/** Se monta en `/admin/images`. */
export const adminImagesRouter: Router = Router();

adminImagesRouter.patch('/:imageId', async (req, res) => {
  const { imageId } = imageParamsSchema.parse(req.params);
  const body = updateImageSchema.parse(req.body);
  res.status(200).json(await patchImage(pool, imageId, body));
});

adminImagesRouter.delete('/:imageId', async (req, res) => {
  const { imageId } = imageParamsSchema.parse(req.params);
  await removeImage(pool, imageId);
  res.status(204).end();
});
