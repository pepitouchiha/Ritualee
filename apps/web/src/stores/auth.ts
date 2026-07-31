import type { AdminUserDto, LoginRequest } from '@ritualee/shared';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import * as adminService from '@/services/admin.service';

/**
 * Sesion del panel. El token vive en una cookie httpOnly (`rt_admin`), asi que
 * aqui solo se guarda el usuario: el front nunca ve ni manipula el JWT.
 */
export const useAuthStore = defineStore('auth', () => {
  const user = ref<AdminUserDto | null>(null);
  const loading = ref(false);
  /** `true` cuando ya se intento `fetchMe` al menos una vez en esta sesion. */
  const resolved = ref(false);

  const isAuthenticated = computed(() => user.value !== null);

  async function login(payload: LoginRequest): Promise<AdminUserDto> {
    loading.value = true;
    try {
      const result = await adminService.login(payload);
      user.value = result;
      resolved.value = true;
      return result;
    } finally {
      loading.value = false;
    }
  }

  async function logout(): Promise<void> {
    try {
      await adminService.logout();
    } finally {
      user.value = null;
      resolved.value = true;
    }
  }

  /** Recupera la sesion al recargar. Solo se intenta una vez por sesion. */
  async function fetchMe(force = false): Promise<AdminUserDto | null> {
    if (resolved.value && !force) return user.value;

    loading.value = true;
    try {
      user.value = await adminService.fetchMe();
    } catch {
      // 401 y errores de red se tratan igual: no hay sesion utilizable.
      user.value = null;
    } finally {
      resolved.value = true;
      loading.value = false;
    }
    return user.value;
  }

  /** Lo invoca el hook global de `http.ts` ante un 401 bajo `/admin`. */
  function clear(): void {
    user.value = null;
    resolved.value = true;
  }

  return { user, loading, resolved, isAuthenticated, login, logout, fetchMe, clear };
});
