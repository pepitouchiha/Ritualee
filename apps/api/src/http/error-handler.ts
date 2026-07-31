import type { ApiErrorBody, ValidationDetail } from '@ritualee/shared';
import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';

import type { AppError } from '../lib/errors.js';
import { internal, isAppError, payloadTooLarge, validation } from '../lib/errors.js';
import { logger } from '../lib/logger.js';
import { isPgError, translatePgError } from '../lib/pg-errors.js';

function zodToDetails(error: ZodError): ValidationDetail[] {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

function isJsonSyntaxError(error: unknown): boolean {
  return (
    error instanceof SyntaxError && 'body' in error && (error as { status?: number }).status === 400
  );
}

/**
 * Traduce cualquier cosa lanzada por la aplicacion a un `AppError`.
 * Exportada para poder testear la traduccion sin levantar HTTP.
 */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;

  if (error instanceof ZodError) {
    return validation('Los datos enviados no son validos', zodToDetails(error));
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return payloadTooLarge('El archivo supera el tamano maximo permitido');
    }
    if (error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE') {
      return validation('Enviaste mas archivos de los permitidos');
    }
    return validation('No pudimos procesar los archivos enviados');
  }

  if (isJsonSyntaxError(error)) {
    return validation('El cuerpo de la peticion no es JSON valido');
  }

  if (isPgError(error)) {
    const translated = translatePgError(error);
    if (translated) return translated;
  }

  return internal('Ocurrio un error inesperado', { cause: error });
}

/** Error handler central. Nunca filtra SQL, stack ni detalles internos al cliente. */
export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const appError = toAppError(error);

  const context = {
    method: req.method,
    path: req.originalUrl,
    code: appError.code,
    status: appError.status,
  };

  if (appError.status >= 500) {
    logger.error(appError.message, { ...context, error: appError.cause ?? error });
  } else {
    logger.warn(appError.message, context);
  }

  const body: ApiErrorBody = {
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details ? { details: appError.details } : {}),
    },
  };

  if (res.headersSent) return;
  res.status(appError.status).json(body);
};
