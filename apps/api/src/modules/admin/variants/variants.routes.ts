import { Router } from 'express';

import { pool } from '../../../db/pool.js';
import { soldOutSchema } from '../products/products.schemas.js';
import {
  createVariantSchema,
  productParamsSchema,
  updateVariantSchema,
  variantParamsSchema,
} from './variants.schemas.js';
import {
  createVariant,
  patchVariant,
  removeVariant,
  setVariantSoldOut,
} from './variants.service.js';

/** Se monta en `/admin/products/:productId/variants`. */
export const productVariantsRouter: Router = Router({ mergeParams: true });

productVariantsRouter.post('/', async (req, res) => {
  const { productId } = productParamsSchema.parse(req.params);
  const body = createVariantSchema.parse(req.body);
  res.status(201).json(await createVariant(pool, productId, body));
});

/** Se monta en `/admin/variants`. */
export const adminVariantsRouter: Router = Router();

adminVariantsRouter.patch('/:variantId', async (req, res) => {
  const { variantId } = variantParamsSchema.parse(req.params);
  const body = updateVariantSchema.parse(req.body);
  res.status(200).json(await patchVariant(pool, variantId, body));
});

adminVariantsRouter.patch('/:variantId/sold-out', async (req, res) => {
  const { variantId } = variantParamsSchema.parse(req.params);
  const body = soldOutSchema.parse(req.body);
  res.status(200).json(await setVariantSoldOut(pool, variantId, body.isSoldOut));
});

adminVariantsRouter.delete('/:variantId', async (req, res) => {
  const { variantId } = variantParamsSchema.parse(req.params);
  await removeVariant(pool, variantId);
  res.status(204).end();
});
