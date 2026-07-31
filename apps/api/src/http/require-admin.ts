import type { RequestHandler } from 'express';

import { pool } from '../db/pool.js';
import { unauthorized } from '../lib/errors.js';
import { ADMIN_COOKIE_NAME } from '../modules/auth/auth.cookie.js';
import { getAdminById } from '../modules/auth/auth.service.js';
import { verifyAdminToken } from '../modules/auth/auth.tokens.js';

/**
 * Protege todo lo que cuelga de `/api/v1/admin` (salvo el propio login).
 * Lee la cookie `rt_admin`, verifica el JWT y carga el usuario.
 */
export const requireAdmin: RequestHandler = async (req, _res, next) => {
  try {
    const token = (req.cookies as Record<string, string | undefined> | undefined)?.[
      ADMIN_COOKIE_NAME
    ];
    if (!token) {
      next(unauthorized('Necesitas iniciar sesión'));
      return;
    }

    const claims = await verifyAdminToken(token).catch(() => null);
    if (!claims) {
      next(unauthorized('Tu sesión expiró. Vuelve a iniciar sesión.'));
      return;
    }

    const admin = await getAdminById(pool, claims.sub);
    if (!admin) {
      next(unauthorized('Tu sesión ya no es válida'));
      return;
    }

    req.admin = admin;
    next();
  } catch (error) {
    next(error);
  }
};
