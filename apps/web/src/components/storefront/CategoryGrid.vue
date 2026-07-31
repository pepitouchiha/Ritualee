<script setup lang="ts">
import { RouterLink } from 'vue-router';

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
      <h2 id="categorias-titulo" class="section__title">Nuestras categorías</h2>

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

      <ul v-else class="grid">
        <li v-for="category in categories ?? []" :key="category.id">
          <RouterLink
            class="category"
            :to="{ path: '/catalogo', query: { categoria: category.slug } }"
          >
            <span class="category__name rt-display">{{ category.name }}</span>
            <span class="category__count">
              {{ category.productCount }}
              {{ category.productCount === 1 ? 'producto' : 'productos' }}
            </span>
          </RouterLink>
        </li>
      </ul>
    </AppContainer>
  </section>
</template>

<style scoped>
.section__title {
  margin-bottom: var(--rt-space-6);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--rt-space-4);
}

.category-skeleton {
  height: 130px;
}

.category {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-2);
  height: 100%;
  padding: var(--rt-space-6) var(--rt-space-5);
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-lg);
  background: var(--rt-white);
  text-decoration: none;
  color: var(--rt-color-text);
  transition: box-shadow var(--rt-transition);
}

.category:hover {
  box-shadow: var(--rt-shadow-md);
  color: var(--rt-color-primary);
}

.category__name {
  font-size: var(--rt-text-xl);
}

.category__count {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}
</style>
