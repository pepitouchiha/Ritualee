import type {
  ApiErrorBody,
  ApiErrorCode,
  IncompatibleVariantDetail,
  ValidationDetail,
} from '@ritualee/shared';

/**
 * Unico punto del storefront que llama a `fetch` (FE-3). Ningun componente ni
 * store hace peticiones por su cuenta.
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';
const TIMEOUT_MS = 15_000;

export type ApiErrorDetails = ValidationDetail[] | IncompatibleVariantDetail[];

/** Error normalizado de la API: siempre trae `code`, `message` y `status`. */
export class ApiClientError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details: ApiErrorDetails | undefined;

  constructor(code: ApiErrorCode, message: string, status: number, details?: ApiErrorDetails) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.details = details;
  }

  /** `details` de un `VALIDATION_ERROR`, ya estrechado. */
  get validationDetails(): ValidationDetail[] {
    if (this.code !== 'VALIDATION_ERROR' || this.details === undefined) return [];
    return this.details as ValidationDetail[];
  }

  /** `details` de un `409 INCOMPATIBLE_SIZE_GROUP` (D9), ya estrechado. */
  get incompatibleVariants(): IncompatibleVariantDetail[] {
    if (this.code !== 'INCOMPATIBLE_SIZE_GROUP' || this.details === undefined) return [];
    return this.details as IncompatibleVariantDetail[];
  }
}

/**
 * Hook global: un `401` en cualquier llamada bajo `/admin` limpia la sesion y
 * lleva al login. Lo registra `main.ts` para no acoplar esta capa al router ni
 * a Pinia (evita el ciclo de imports).
 */
type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  /** Cuerpo JSON. Se ignora si se pasa `formData`. */
  body?: unknown;
  /** Cuerpo `multipart/form-data` (subida de imagenes). */
  formData?: FormData;
  /** Se serializan omitiendo `undefined` y `null`. */
  query?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
}

function buildUrl(path: string, query: RequestOptions['query']): string {
  const url = `${BASE_URL}${path}`;
  if (query === undefined) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  const serialized = params.toString();
  return serialized === '' ? url : `${url}?${serialized}`;
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false;
  const error = (value as { error: unknown }).error;
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  );
}

async function toApiClientError(response: Response): Promise<ApiClientError> {
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (isApiErrorBody(payload)) {
    return new ApiClientError(
      payload.error.code,
      payload.error.message,
      response.status,
      payload.error.details,
    );
  }

  // La API devolvio algo que no es el envelope (proxy caido, HTML de error...).
  return new ApiClientError(
    'INTERNAL_ERROR',
    'No pudimos completar la operación. Inténtalo de nuevo.',
    response.status,
  );
}

/** Combina el `signal` del llamante con el del timeout interno. */
function withTimeout(external: AbortSignal | undefined): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('timeout')), TIMEOUT_MS);

  const abortFromExternal = (): void => controller.abort(external?.reason);
  if (external !== undefined) {
    if (external.aborted) abortFromExternal();
    else external.addEventListener('abort', abortFromExternal, { once: true });
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      external?.removeEventListener('abort', abortFromExternal);
    },
  };
}

/**
 * Petición HTTP tipada. `T` es el tipo del cuerpo de la respuesta; usa
 * `request<void>(...)` para los `204`.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, formData, query, signal: externalSignal } = options;
  const { signal, cleanup } = withTimeout(externalSignal);

  const headers: Record<string, string> = { Accept: 'application/json' };
  let payload: BodyInit | undefined;

  if (formData !== undefined) {
    // El navegador pone el `Content-Type` con el boundary correcto.
    payload = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: payload,
      credentials: 'include',
      signal,
    });
  } catch {
    cleanup();
    if (signal.aborted) {
      throw new ApiClientError(
        'INTERNAL_ERROR',
        'La conexión tardó demasiado. Revisa tu red e inténtalo de nuevo.',
        0,
      );
    }
    throw new ApiClientError(
      'INTERNAL_ERROR',
      'No pudimos conectar con la tienda. Revisa tu conexión.',
      0,
      undefined,
    );
  } finally {
    cleanup();
  }

  if (!response.ok) {
    const error = await toApiClientError(response);
    if (error.status === 401 && path.startsWith('/admin')) {
      onUnauthorized?.();
    }
    throw error;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const http = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body' | 'formData'>) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  delete: <T = void>(path: string, options?: Omit<RequestOptions, 'method'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};
