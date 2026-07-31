import type { ApiErrorCode, IncompatibleVariantDetail, ValidationDetail } from '@ritualee/shared';

export type ErrorDetails = ValidationDetail[] | IncompatibleVariantDetail[];

/**
 * Error de aplicacion. El error handler lo convierte al envelope `ApiErrorBody`.
 * El `message` viaja al cliente: en espanol, legible y sin detalles internos.
 */
export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details: ErrorDetails | undefined;

  constructor(
    code: ApiErrorCode,
    status: number,
    message: string,
    details?: ErrorDetails,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

export const validation = (
  message = 'Los datos enviados no son validos',
  details?: ValidationDetail[],
): AppError => new AppError('VALIDATION_ERROR', 400, message, details);

export const unauthorized = (message = 'No autorizado'): AppError =>
  new AppError('UNAUTHORIZED', 401, message);

export const forbidden = (message = 'No tienes permiso para hacer esto'): AppError =>
  new AppError('FORBIDDEN', 403, message);

export const notFound = (message = 'No encontramos lo que buscas'): AppError =>
  new AppError('NOT_FOUND', 404, message);

export const conflict = (message = 'El registro ya existe'): AppError =>
  new AppError('CONFLICT', 409, message);

export const categoryNotEmpty = (
  message = 'Esta categoria tiene productos asociados. Muevelos o eliminalos primero.',
): AppError => new AppError('CATEGORY_NOT_EMPTY', 409, message);

export const incompatibleSizeGroup = (
  message: string,
  details?: IncompatibleVariantDetail[],
): AppError => new AppError('INCOMPATIBLE_SIZE_GROUP', 409, message, details);

export const payloadTooLarge = (message = 'El archivo es demasiado grande'): AppError =>
  new AppError('PAYLOAD_TOO_LARGE', 413, message);

export const unsupportedMediaType = (message = 'Formato de archivo no admitido'): AppError =>
  new AppError('UNSUPPORTED_MEDIA_TYPE', 415, message);

export const rateLimited = (
  message = 'Demasiados intentos. Espera unos minutos e intentalo de nuevo.',
): AppError => new AppError('RATE_LIMITED', 429, message);

export const internal = (
  message = 'Ocurrio un error inesperado',
  options?: { cause?: unknown },
): AppError => new AppError('INTERNAL_ERROR', 500, message, undefined, options);
