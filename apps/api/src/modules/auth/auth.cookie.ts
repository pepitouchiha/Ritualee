import type { CookieOptions } from 'express';

import { env } from '../../config/env.js';
import { SESSION_TTL_SECONDS } from './auth.tokens.js';

export const ADMIN_COOKIE_NAME = 'rt_admin';
/** La cookie solo viaja a las rutas del panel. */
export const ADMIN_COOKIE_PATH = '/api/v1/admin';

/**
 * D7: `httpOnly` + `sameSite: 'strict'` (mitigacion de CSRF, panel y API en el
 * mismo sitio) + `secure` solo detras de HTTPS.
 */
export function adminCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: env.COOKIE_SECURE,
    path: ADMIN_COOKIE_PATH,
    maxAge: SESSION_TTL_SECONDS * 1000,
  };
}

export function clearAdminCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: env.COOKIE_SECURE,
    path: ADMIN_COOKIE_PATH,
  };
}
