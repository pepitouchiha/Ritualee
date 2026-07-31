import type { AdminUserDto } from '@ritualee/shared';

declare global {
  namespace Express {
    interface Request {
      /** Lo instala `requireAdmin` tras verificar la cookie `rt_admin`. */
      admin?: AdminUserDto;
    }
  }
}

export {};
