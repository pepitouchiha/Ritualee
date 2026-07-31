import type { NavigationGuardWithThis, RouteLocationNormalized } from 'vue-router';

import { useAuthStore } from '@/stores/auth';

/** Ruta a la que aterriza el panel tras autenticarse. */
export const ADMIN_HOME = '/admin/productos';

function redirectTarget(route: RouteLocationNormalized): string {
  const raw = route.query.redirect;
  const value = Array.isArray(raw) ? raw[0] : raw;
  // Solo rutas internas del panel: nunca un destino absoluto externo.
  if (typeof value === 'string' && value.startsWith('/admin') && !value.startsWith('//')) {
    return value;
  }
  return ADMIN_HOME;
}

/**
 * Guard global (FE-10).
 *
 * - Sin sesion en `/admin/*` -> `/admin/login?redirect=<ruta>`.
 * - Con sesion en `/admin/login` -> `/admin/productos`.
 *
 * `fetchMe` se intenta una sola vez por sesion: el store recuerda que ya se
 * resolvio, asi que recargar la pagina no dispara una peticion por navegacion.
 */
export const requireAuth: NavigationGuardWithThis<undefined> = async (to) => {
  const isAdminRoute = to.path.startsWith('/admin');
  if (!isAdminRoute) return true;

  const auth = useAuthStore();
  if (!auth.resolved) {
    await auth.fetchMe();
  }

  if (to.meta.requiresAuth === true && !auth.isAuthenticated) {
    return { path: '/admin/login', query: { redirect: to.fullPath } };
  }

  if (to.name === 'admin-login' && auth.isAuthenticated) {
    return redirectTarget(to);
  }

  return true;
};

export { redirectTarget };
