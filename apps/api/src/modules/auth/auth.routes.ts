import { Router } from 'express';

import { createRateLimit } from '../../http/rate-limit.js';
import { requireAdmin } from '../../http/require-admin.js';
import { getMe, postLogin, postLogout } from './auth.controller.js';

/** D7: 10 intentos por IP cada 15 minutos, solo en el login. */
export const loginRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Demasiados intentos de inicio de sesión. Espera unos minutos.',
});

export const authRouter: Router = Router();

authRouter.post('/login', loginRateLimit.middleware, postLogin);
authRouter.post('/logout', postLogout);
authRouter.get('/me', requireAdmin, getMe);
