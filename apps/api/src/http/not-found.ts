import type { RequestHandler } from 'express';

import { notFound } from '../lib/errors.js';

/** Ultima ruta registrada: convierte cualquier 404 en el envelope de la API. */
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(notFound(`No existe la ruta ${req.method} ${req.path}`));
};
