<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { RouterView, useRoute } from 'vue-router';

import ToastHost from '@/components/common/ToastHost.vue';
import AppFooter from '@/components/layout/AppFooter.vue';
import AppHeader from '@/components/layout/AppHeader.vue';
import { useConfigStore } from '@/stores/config';

const route = useRoute();
const config = useConfigStore();

/**
 * El panel trae su propio layout (`AdminLayout.vue`): estetica sobria y densa,
 * no la aireada del storefront. Aqui solo se decide cual de los dos envuelve
 * a la vista.
 */
const isAdmin = computed(() => route.path.startsWith('/admin'));

onMounted(() => {
  void config.load();
});
</script>

<template>
  <a class="rt-skip-link" href="#contenido">Saltar al contenido</a>

  <template v-if="isAdmin">
    <RouterView />
  </template>

  <template v-else>
    <AppHeader />
    <main id="contenido" class="main">
      <RouterView />
    </main>
    <AppFooter />
  </template>

  <ToastHost />
</template>

<style scoped>
.main {
  min-height: 60vh;
}
</style>
