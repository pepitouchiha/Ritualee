<script setup lang="ts">
import { RouterLink } from 'vue-router';

const LINKS = [
  { to: '/admin/productos', label: 'Productos' },
  { to: '/admin/categorias', label: 'Categorías' },
  { to: '/admin/colores-y-tallas', label: 'Colores y tallas' },
] as const;
</script>

<template>
  <nav class="sidebar" aria-label="Secciones del panel">
    <p class="sidebar__brand rt-display">Ritualeé</p>
    <ul class="sidebar__list">
      <li v-for="link in LINKS" :key="link.to">
        <RouterLink class="sidebar__link" :to="link.to">{{ link.label }}</RouterLink>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.sidebar {
  padding: var(--rt-space-4);
  border-right: 1px solid var(--rt-border-subtle);
  background: var(--rt-white);
}

.sidebar__brand {
  font-size: var(--rt-text-lg);
  color: var(--rt-wine-600);
  margin-bottom: var(--rt-space-5);
  letter-spacing: var(--rt-tracking-wider);
}

.sidebar__list {
  display: flex;
  flex-direction: row;
  gap: var(--rt-space-1);
  overflow-x: auto;
}

.sidebar__link {
  display: block;
  padding: var(--rt-space-2) var(--rt-space-3);
  border-radius: var(--rt-radius-sm);
  color: var(--rt-color-text);
  text-decoration: none;
  font-size: var(--rt-text-sm);
  white-space: nowrap;
}

.sidebar__link:hover {
  background: var(--rt-surface-soft);
}

.sidebar__link.router-link-active {
  background: var(--rt-surface-soft);
  color: var(--rt-wine-600);
  font-weight: 500;
}

@media (min-width: 900px) {
  .sidebar__list {
    flex-direction: column;
    overflow-x: visible;
  }
}
</style>
