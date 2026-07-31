import type { CartValidateRequest, CartValidateResponse } from '@ritualee/shared';

import { http } from './http';

/**
 * `POST /api/v1/cart/validate` (D2).
 *
 * Es un `SELECT` disfrazado de POST: no persiste nada, no crea sesion y no
 * identifica al usuario. Usa POST solo para poder mandar la lista de items en
 * el body.
 */
export function validateCart(
  payload: CartValidateRequest,
  signal?: AbortSignal,
): Promise<CartValidateResponse> {
  return http.post<CartValidateResponse>('/cart/validate', payload, { signal });
}
