import { Router } from 'express';

import { getCategories, getProductBySlug, getProducts } from './catalog.controller.js';

export const categoriesRouter: Router = Router();
categoriesRouter.get('/', getCategories);

export const productsRouter: Router = Router();
productsRouter.get('/', getProducts);
productsRouter.get('/:slug', getProductBySlug);
