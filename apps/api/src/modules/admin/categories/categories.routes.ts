import { Router } from 'express';

import { pool } from '../../../db/pool.js';
import {
  createCategorySchema,
  updateCategorySchema,
  uuidParamSchema,
} from './categories.schemas.js';
import {
  createCategory,
  listAdminCategories,
  patchCategory,
  removeCategory,
} from './categories.service.js';

export const adminCategoriesRouter: Router = Router();

adminCategoriesRouter.get('/', async (_req, res) => {
  res.status(200).json(await listAdminCategories(pool));
});

adminCategoriesRouter.post('/', async (req, res) => {
  const body = createCategorySchema.parse(req.body);
  res.status(201).json(await createCategory(pool, body));
});

adminCategoriesRouter.patch('/:id', async (req, res) => {
  const { id } = uuidParamSchema.parse(req.params);
  const body = updateCategorySchema.parse(req.body);
  res.status(200).json(await patchCategory(pool, id, body));
});

adminCategoriesRouter.delete('/:id', async (req, res) => {
  const { id } = uuidParamSchema.parse(req.params);
  await removeCategory(pool, id);
  res.status(204).end();
});
