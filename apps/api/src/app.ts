import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Router } from 'express';
import helmet from 'helmet';

import { env } from './config/env.js';
import { checkDbConnection } from './db/pool.js';
import { errorHandler } from './http/error-handler.js';
import { notFoundHandler } from './http/not-found.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { cartRouter } from './modules/cart/cart.routes.js';
import { categoriesRouter, productsRouter } from './modules/catalog/catalog.routes.js';
import { configRouter } from './modules/config/config.routes.js';

export const API_PREFIX = '/api/v1';

export function createApp(): express.Express {
  const app = express();

  app.disable('x-powered-by');
  // Necesario para que `req.ip` sea real detras de un proxy (rate limit del login).
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/health', async (_req, res) => {
    const up = await checkDbConnection();
    res.status(200).json({ status: 'ok', db: up ? 'up' : 'down' });
  });

  // Imagenes: nombre de archivo con uuid, asi que son inmutables y cacheables.
  app.use(
    '/uploads',
    helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }),
    express.static(env.uploadDir, {
      maxAge: '1y',
      immutable: true,
      index: false,
      fallthrough: true,
    }),
  );

  const api = Router();
  api.use('/config', configRouter);
  api.use('/categories', categoriesRouter);
  api.use('/products', productsRouter);
  api.use('/cart', cartRouter);
  api.use('/admin', adminRouter);

  app.use(API_PREFIX, api);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
