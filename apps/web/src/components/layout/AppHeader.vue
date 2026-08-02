<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

import isotype from '@/assets/brand/isotype.svg';
import wordmark from '@/assets/brand/wordmark.svg';
import AppContainer from '@/components/layout/AppContainer.vue';
import { useAsync } from '@/composables/useAsync';
import { fetchCategories } from '@/services/catalog.service';
import { useCartStore } from '@/stores/cart';

const route = useRoute();
const cart = useCartStore();
const { itemCount } = storeToRefs(cart);

/** El menu falla en silencio: un header sin categorias sigue siendo usable. */
const { data: categories } = useAsync((signal) => fetchCategories(signal));

const menuOpen = ref(false);
const navId = 'rt-primary-nav';

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false;
  },
);

/**
 * El header se desmonta y remonta en cada transicion storefront <-> /admin/*
 * (`App.vue` solo lo renderiza en la rama no-admin), asi que el listener tiene
 * que retirarse: si no, cada montaje deja viva una closure sobre el `menuOpen`
 * de una instancia ya destruida.
 */
function onDocumentKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') menuOpen.value = false;
}

onMounted(() => document.addEventListener('keydown', onDocumentKeydown));
onBeforeUnmount(() => document.removeEventListener('keydown', onDocumentKeydown));
</script>

<template>
  <header class="header">
    <AppContainer class="header__inner">
      <RouterLink to="/" class="header__brand" aria-label="Ritualeé — ir al inicio">
        <img :src="isotype" alt="" class="header__isotype" width="34" height="34" />
        <img :src="wordmark" alt="Ritualeé" class="header__wordmark" width="122" height="28" />
      </RouterLink>

      <button
        type="button"
        class="header__toggle"
        :aria-expanded="menuOpen"
        :aria-controls="navId"
        @click="menuOpen = !menuOpen"
      >
        <span aria-hidden="true">{{ menuOpen ? '✕' : '☰' }}</span>
        <span class="rt-visually-hidden">
          {{ menuOpen ? 'Cerrar menú' : 'Abrir menú' }}
        </span>
      </button>

      <nav
        :id="navId"
        class="header__nav"
        :class="{ 'header__nav--open': menuOpen }"
        aria-label="Categorías"
      >
        <ul class="header__links">
          <li>
            <RouterLink to="/catalogo" class="header__link">Todo</RouterLink>
          </li>
          <li v-for="category in categories ?? []" :key="category.id">
            <RouterLink
              class="header__link"
              :to="{ path: '/catalogo', query: { categoria: category.slug } }"
            >
              {{ category.name }}
            </RouterLink>
          </li>
        </ul>
      </nav>

      <RouterLink to="/carrito" class="header__cart">
        <span aria-hidden="true" class="header__cart-icon">◇</span>
        <span class="header__cart-label">Carrito</span>
        <span v-if="itemCount > 0" class="header__cart-count" aria-hidden="true">
          {{ itemCount }}
        </span>
        <span class="rt-visually-hidden">
          Carrito, {{ itemCount }} {{ itemCount === 1 ? 'artículo' : 'artículos' }}
        </span>
      </RouterLink>
    </AppContainer>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: var(--rt-white);
  border-bottom: 1px solid var(--rt-border-subtle);
}

.header__inner {
  display: flex;
  align-items: center;
  gap: var(--rt-space-4);
  min-height: var(--rt-header-height);
  flex-wrap: wrap;
}

.header__brand {
  display: flex;
  align-items: center;
  /* Lockup isotipo + logotipo (pag. 8 del manual, "isotipo a la izquierda"):
     el icono mide ~1.23x la altura del wordmark y el hueco entre ambos es
     ~14% del ancho del icono, medido sobre el propio manual. */
  gap: 5px;
  margin-right: auto;
}

.header__isotype {
  height: 34px;
  width: auto;
}

.header__wordmark {
  height: 28px;
  width: auto;
}

.header__toggle {
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-pill);
  background: transparent;
  color: var(--rt-color-primary);
  padding: var(--rt-space-2) var(--rt-space-3);
  line-height: 1;
}

.header__nav {
  display: none;
  width: 100%;
  order: 3;
}

.header__nav--open {
  display: block;
}

.header__links {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-1);
  padding-block: var(--rt-space-3);
  border-top: 1px solid var(--rt-border-subtle);
}

.header__link {
  display: block;
  padding: var(--rt-space-2) 0;
  color: var(--rt-color-text);
  text-decoration: none;
  font-size: var(--rt-text-sm);
  letter-spacing: var(--rt-tracking-wide);
  text-transform: uppercase;
}

.header__link:hover,
.header__link.router-link-active {
  color: var(--rt-color-primary);
}

.header__cart {
  display: inline-flex;
  align-items: center;
  gap: var(--rt-space-2);
  padding: var(--rt-space-2) var(--rt-space-4);
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-pill);
  color: var(--rt-color-primary);
  text-decoration: none;
  font-size: var(--rt-text-sm);
}

.header__cart:hover {
  background: var(--rt-surface-soft);
}

.header__cart-label {
  display: none;
}

.header__cart-count {
  min-width: 22px;
  padding: 0 6px;
  border-radius: var(--rt-radius-pill);
  background: var(--rt-color-primary);
  color: var(--rt-color-text-on-primary);
  font-size: var(--rt-text-xs);
  text-align: center;
  line-height: 22px;
}

@media (min-width: 768px) {
  .header__toggle {
    display: none;
  }

  .header__nav {
    display: block;
    width: auto;
    order: 0;
  }

  .header__links {
    flex-direction: row;
    gap: var(--rt-space-5);
    padding-block: 0;
    border-top: 0;
  }

  .header__cart-label {
    display: inline;
  }
}
</style>
