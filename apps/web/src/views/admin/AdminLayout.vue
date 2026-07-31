<script setup lang="ts">
import { ref } from 'vue';
import { RouterView, useRouter } from 'vue-router';

import AdminSidebar from '@/components/admin/AdminSidebar.vue';
import AdminTopbar from '@/components/admin/AdminTopbar.vue';
import { useAuthStore } from '@/stores/auth';

/**
 * Estetica del panel: sobria, densa y legible. Aqui NO se aplica el aire del
 * storefront; si la paleta de marca.
 */
const auth = useAuthStore();
const router = useRouter();

const loggingOut = ref(false);

async function onLogout(): Promise<void> {
  loggingOut.value = true;
  try {
    await auth.logout();
    await router.replace('/admin/login');
  } finally {
    loggingOut.value = false;
  }
}
</script>

<template>
  <div class="admin">
    <AdminSidebar class="admin__sidebar" />

    <div class="admin__main">
      <AdminTopbar
        :display-name="auth.user?.displayName ?? '—'"
        :logging-out="loggingOut"
        @logout="onLogout"
      />

      <main id="contenido" class="admin__content">
        <RouterView />
      </main>
    </div>

    <!-- El `ToastHost` lo monta `App.vue` para toda la app: aqui seria un
         segundo `aria-live` sobre el mismo store, anunciado dos veces. -->
  </div>
</template>

<style scoped>
.admin {
  min-height: 100vh;
  display: grid;
  grid-template-rows: auto 1fr;
  background: var(--rt-surface-muted);
}

.admin__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.admin__content {
  padding: var(--rt-space-5);
  /* Panel denso: linea base mas compacta que el storefront. */
  font-size: var(--rt-text-sm);
  line-height: 1.5;
}

@media (min-width: 900px) {
  .admin {
    grid-template-rows: none;
    grid-template-columns: 220px 1fr;
  }

  .admin__sidebar {
    grid-row: 1 / -1;
  }
}
</style>
