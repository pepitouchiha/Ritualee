<script setup lang="ts">
import { RouterLink } from 'vue-router';

import isotype from '@/assets/brand/isotype.svg';
import StateMessage from '@/components/common/StateMessage.vue';
import AppContainer from '@/components/layout/AppContainer.vue';
import { useAsync } from '@/composables/useAsync';
import { fetchCategories } from '@/services/catalog.service';

const {
  data: categories,
  error,
  loading,
  settled,
  retry,
} = useAsync((signal) => fetchCategories(signal));
</script>

<template>
  <section class="rt-section rt-section--soft" aria-labelledby="categorias-titulo">
    <AppContainer>
      <header class="rail__header">
        <h2 id="categorias-titulo">El ritual, en orden</h2>
        <p class="rail__lead">Así se vive una noche completa en Ritualeé, un paso a la vez.</p>
      </header>

      <div v-if="loading && !settled" class="grid" aria-hidden="true">
        <div v-for="index in 4" :key="index" class="rt-skeleton category-skeleton" />
      </div>

      <StateMessage
        v-else-if="error !== null"
        tone="error"
        title="No pudimos cargar las categorías"
        :description="error.message"
        :on-retry="retry"
      />

      <StateMessage
        v-else-if="(categories ?? []).length === 0"
        title="Todavía no hay categorías"
        description="Vuelve pronto: estamos preparando la colección."
      />

      <!--
        `<ol>` a proposito: el orden de las categorias (pijama -> bata ->
        pantuflas -> set) es el orden real de una rutina nocturna, no un
        agrupamiento arbitrario. La linea que las conecta hace visible esa
        secuencia en vez de mostrar 4 tarjetas sueltas.
      -->
      <ol v-else class="rail">
        <li v-for="category in categories ?? []" :key="category.id" class="rail__step">
          <RouterLink
            class="rail__link"
            :to="{ path: '/catalogo', query: { categoria: category.slug } }"
          >
            <span class="rail__marker" aria-hidden="true">
              <span class="rail__halo" />
              <span class="rail__icon" :style="{ '--rt-icon': `url(${isotype})` }" />
            </span>
            <span class="rail__name rt-display">{{ category.name }}</span>
            <span class="rail__count">
              {{ category.productCount }}
              {{ category.productCount === 1 ? 'producto' : 'productos' }}
            </span>
          </RouterLink>
        </li>
      </ol>
    </AppContainer>
  </section>
</template>

<style scoped>
.rail__header {
  margin-bottom: var(--rt-space-7);
}

.rail__lead {
  margin-top: var(--rt-space-2);
  color: var(--rt-color-text-muted);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--rt-space-4);
}

.category-skeleton {
  height: 130px;
}

/* --- Riel: version movil, linea vertical a la izquierda ------------------ */

.rail {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-6);
}

.rail::before {
  content: '';
  position: absolute;
  top: 28px;
  bottom: 28px;
  left: 27px;
  width: 1px;
  background: var(--rt-rose-400);
}

.rail__link {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 56px 1fr;
  grid-template-rows: auto auto;
  align-items: center;
  column-gap: var(--rt-space-4);
  color: inherit;
  text-decoration: none;
}

.rail__marker {
  position: relative;
  grid-row: 1 / 3;
  width: 56px;
  height: 56px;
}

.rail__name,
.rail__count {
  grid-column: 2;
}

.rail__halo {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: var(--rt-white);
  box-shadow: var(--rt-shadow-sm);
  transition: box-shadow var(--rt-transition);
}

.rail__icon {
  position: absolute;
  inset: 0;
  margin: auto;
  width: 26px;
  height: 26px;
  background-color: var(--rt-wine-600);
  -webkit-mask-image: var(--rt-icon);
  mask-image: var(--rt-icon);
  -webkit-mask-size: contain;
  mask-size: contain;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-position: center;
  mask-position: center;
  transition: transform var(--rt-transition);
}

.rail__name {
  font-size: var(--rt-text-lg);
}

.rail__count {
  display: block;
  margin-top: 2px;
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}

.rail__link:hover .rail__halo,
.rail__link:focus-visible .rail__halo {
  box-shadow: var(--rt-shadow-md);
}

.rail__link:hover .rail__icon,
.rail__link:focus-visible .rail__icon {
  transform: scale(1.12);
}

/* --- Riel: version escritorio, linea horizontal a la altura del marcador - */

@media (min-width: 900px) {
  .rail {
    flex-direction: row;
    justify-content: space-between;
    gap: var(--rt-space-5);
  }

  .rail::before {
    top: 28px;
    bottom: auto;
    left: 56px;
    right: 56px;
    width: auto;
    height: 1px;
  }

  .rail__step {
    flex: 1;
    display: flex;
    justify-content: center;
  }

  .rail__link {
    grid-template-columns: 1fr;
    justify-items: center;
    row-gap: var(--rt-space-3);
    text-align: center;
    max-width: 200px;
  }

  .rail__marker {
    grid-row: auto;
    margin-inline: auto;
  }

  .rail__name,
  .rail__count {
    grid-column: auto;
  }
}
</style>
