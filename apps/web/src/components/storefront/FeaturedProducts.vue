<script setup lang="ts">
import { computed } from 'vue';

import BaseButton from '@/components/common/BaseButton.vue';
import StateMessage from '@/components/common/StateMessage.vue';
import AppContainer from '@/components/layout/AppContainer.vue';
import ProductCard from '@/components/storefront/ProductCard.vue';
import ProductGridSkeleton from '@/components/storefront/ProductGridSkeleton.vue';
import { useAsync } from '@/composables/useAsync';
import { fetchProducts } from '@/services/catalog.service';

const { data, error, loading, settled, retry } = useAsync((signal) =>
  fetchProducts({ sort: 'destacados', pageSize: 8 }, signal),
);

const products = computed(() => data.value?.items ?? []);
</script>

<template>
  <section class="rt-section" aria-labelledby="destacados-titulo">
    <AppContainer>
      <header class="section__header">
        <h2 id="destacados-titulo">Selección de la casa</h2>
        <BaseButton to="/catalogo" variant="ghost" size="sm">Ver todo</BaseButton>
      </header>

      <ProductGridSkeleton v-if="loading && !settled" :count="4" />

      <StateMessage
        v-else-if="error !== null"
        tone="error"
        title="No pudimos cargar los productos"
        :description="error.message"
        :on-retry="retry"
      />

      <StateMessage
        v-else-if="products.length === 0"
        title="Aún no hay productos publicados"
        description="Estamos preparando la colección; vuelve pronto."
      />

      <ul v-else class="grid">
        <li v-for="product in products" :key="product.id">
          <ProductCard :product="product" />
        </li>
      </ul>
    </AppContainer>
  </section>
</template>

<style scoped>
.section__header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--rt-space-4);
  margin-bottom: var(--rt-space-6);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: var(--rt-space-6) var(--rt-space-5);
}
</style>
