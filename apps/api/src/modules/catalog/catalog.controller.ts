import type { RequestHandler } from 'express';

import { pool } from '../../db/pool.js';
import { productListQuerySchema, productSlugParamsSchema } from './catalog.schemas.js';
import { getPublicProductDetail, listCategories, listPublicProducts } from './catalog.service.js';

export const getCategories: RequestHandler = async (_req, res) => {
  const categories = await listCategories(pool, true);
  res.status(200).json(categories);
};

export const getProducts: RequestHandler = async (req, res) => {
  const query = productListQuerySchema.parse(req.query);
  const result = await listPublicProducts(pool, {
    categorySlug: query.category,
    q: query.q,
    sort: query.sort,
    page: query.page,
    pageSize: query.pageSize,
    soloDisponibles: query.soloDisponibles,
  });
  res.status(200).json(result);
};

export const getProductBySlug: RequestHandler = async (req, res) => {
  const { slug } = productSlugParamsSchema.parse(req.params);
  const product = await getPublicProductDetail(pool, slug);
  res.status(200).json(product);
};
