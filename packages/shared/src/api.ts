/**
 * Envelope de error, detalles y paginacion. Unico para toda la API.
 * Transcrito del plan `docs/plan/01-catalogo-y-pedido-whatsapp.md`
 * (seccion «Contrato de API»). No desviarse de estos nombres.
 */

export type ApiErrorCode =
  | 'VALIDATION_ERROR' // 400
  | 'UNAUTHORIZED' // 401
  | 'FORBIDDEN' // 403
  | 'NOT_FOUND' // 404
  | 'CONFLICT' // 409  (slug duplicado, variante duplicada)
  | 'CATEGORY_NOT_EMPTY' // 409
  | 'INCOMPATIBLE_SIZE_GROUP' // 409  (ver D9)
  | 'PAYLOAD_TOO_LARGE' // 413
  | 'UNSUPPORTED_MEDIA_TYPE' // 415
  | 'RATE_LIMITED' // 429
  | 'INTERNAL_ERROR'; // 500

export interface ValidationDetail {
  path: string;
  message: string;
}

/** Variantes que impiden un cambio de categoria o de grupo de talla (D9). */
export interface IncompatibleVariantDetail {
  variantId: string;
  sizeCode: string;
  sizeLabel: string;
  sizeGroup: 'ropa' | 'calzado' | 'unica';
  colorName: string;
}

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string; // legible, en espanol, sin detalles internos
    // VALIDATION_ERROR -> ValidationDetail[]
    // INCOMPATIBLE_SIZE_GROUP -> IncompatibleVariantDetail[]
    details?: ValidationDetail[] | IncompatibleVariantDetail[];
  };
}

export interface Paginated<T> {
  items: T[];
  page: number; // 1-based
  pageSize: number;
  total: number;
  totalPages: number;
}
