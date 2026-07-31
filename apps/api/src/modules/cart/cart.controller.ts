import type { RequestHandler } from 'express';

import { pool } from '../../db/pool.js';
import { cartValidateSchema } from './cart.schemas.js';
import { validateCart } from './cart.service.js';

export const postCartValidate: RequestHandler = async (req, res) => {
  const body = cartValidateSchema.parse(req.body);
  const result = await validateCart(pool, body);
  res.status(200).json(result);
};
