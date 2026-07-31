import type { AdminUserDto } from '@ritualee/shared';
import type { RequestHandler } from 'express';

import { pool } from '../../db/pool.js';
import { unauthorized } from '../../lib/errors.js';
import { ADMIN_COOKIE_NAME, adminCookieOptions, clearAdminCookieOptions } from './auth.cookie.js';
import { loginSchema } from './auth.schemas.js';
import { login } from './auth.service.js';

export const postLogin: RequestHandler = async (req, res) => {
  const credentials = loginSchema.parse(req.body);
  const result = await login(pool, credentials.email, credentials.password);

  res.cookie(ADMIN_COOKIE_NAME, result.token, adminCookieOptions());
  res.status(200).json(result.user satisfies AdminUserDto);
};

export const postLogout: RequestHandler = (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, clearAdminCookieOptions());
  res.status(204).end();
};

export const getMe: RequestHandler = (req, res) => {
  if (!req.admin) throw unauthorized('Necesitas iniciar sesión');
  res.status(200).json(req.admin satisfies AdminUserDto);
};
