<script setup lang="ts">
import { RouterLink } from 'vue-router';

import isotype from '@/assets/brand/isotype.svg';
import AppContainer from '@/components/layout/AppContainer.vue';

const year = new Date().getFullYear();
</script>

<template>
  <footer class="footer">
    <AppContainer class="footer__inner">
      <div class="footer__brand">
        <img :src="isotype" alt="" width="40" height="40" class="footer__isotype" />
        <p class="footer__tagline rt-display">Rituales de descanso y autocuidado</p>
      </div>

      <nav class="footer__nav" aria-label="Enlaces del pie">
        <RouterLink to="/catalogo">Catálogo</RouterLink>
        <RouterLink to="/carrito">Carrito</RouterLink>
        <RouterLink to="/admin/login">Panel</RouterLink>
      </nav>

      <p class="footer__legal">
        <span class="footer__made">MADE IN COLOMBIA</span>
        <span>© {{ year }} Ritualeé</span>
      </p>
    </AppContainer>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: var(--rt-space-10);
  padding-block: var(--rt-space-8);
  border-top: 1px solid var(--rt-border-subtle);
  background: var(--rt-surface-muted);
}

.footer__inner {
  display: grid;
  gap: var(--rt-space-6);
}

.footer__brand {
  display: flex;
  align-items: center;
  gap: var(--rt-space-3);
  color: var(--rt-wine-600);
}

.footer__tagline {
  font-size: var(--rt-text-lg);
  color: var(--rt-color-text);
}

.footer__nav {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rt-space-5);
  font-size: var(--rt-text-sm);
}

.footer__nav a {
  text-decoration: none;
}

.footer__nav a:hover {
  text-decoration: underline;
}

.footer__legal {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rt-space-4);
  font-size: var(--rt-text-xs);
  color: var(--rt-color-text-muted);
}

.footer__made {
  letter-spacing: var(--rt-tracking-wider);
}

@media (min-width: 768px) {
  .footer__inner {
    grid-template-columns: 1fr auto;
    align-items: center;
  }

  .footer__legal {
    grid-column: 1 / -1;
    justify-content: space-between;
  }
}
</style>
