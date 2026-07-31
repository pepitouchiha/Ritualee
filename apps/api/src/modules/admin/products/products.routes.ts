import { Router } from 'express';

import { pool } from '../../../db/pool.js';
import { uuidParamSchema } from '../categories/categories.schemas.js';
import {
  adminProductListQuerySchema,
  createProductSchema,
  soldOutSchema,
  updateProductSchema,
} from './products.schemas.js';
import {
  createProduct,
  getAdminProductDetail,
  listAdminProducts,
  patchProduct,
  removeProduct,
  setProductSoldOut,
} from './products.service.js';

export const adminProductsRouter: Router = Router();

adminProductsRouter.get('/', async (req, res) => {
  const query = adminProductListQuerySchema.parse(req.query);
  res.status(200).json(await listAdminProducts(pool, query));
});

adminProductsRouter.post('/', async (req, res) => {
  const body = createProductSchema.parse(req.body);
  res.status(201).json(await createProduct(pool, body));
});

adminProductsRouter.get('/:id', async (req, res) => {
  const { id } = uuidParamSchema.parse(req.params);
  res.status(200).json(await getAdminProductDetail(pool, id));
});

adminProductsRouter.patch('/:id', async (req, res) => {
  const { id } = uuidParamSchema.parse(req.params);
  const body = updateProductSchema.parse(req.body);
  res.status(200).json(await patchProduct(pool, id, body));
});

adminProductsRouter.patch('/:id/sold-out', async (req, res) => {
  const { id } = uuidParamSchema.parse(req.params);
  const body = soldOutSchema.parse(req.body);
  res.status(200).json(await setProductSoldOut(pool, id, body.isSoldOut));
});

adminProductsRouter.delete('/:id', async (req, res) => {
  const { id } = uuidParamSchema.parse(req.params);
  await removeProduct(pool, id);
  res.status(204).end();
});
