<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import StateMessage from '@/components/common/StateMessage.vue';
import AppContainer from '@/components/layout/AppContainer.vue';
import CategoryFilter from '@/components/storefront/CategoryFilter.vue';
import PaginationNav from '@/components/storefront/PaginationNav.vue';
import ProductCard from '@/components/storefront/ProductCard.vue';
import ProductGridSkeleton from '@/components/storefront/ProductGridSkeleton.vue';
import SortSelect from '@/components/storefront/SortSelect.vue';
import { useAsync } from '@/composables/useAsync';
import type { ProductSort } from '@/services/catalog.service';
import { fetchCategories, fetchProducts, isProductSort } from '@/services/catalog.service';

/**
 * Los filtros viven en la query string (`?categoria=&sort=&page=`), no en el
 * estado local: asi la URL es compartible y el boton «atras» funciona (FE-5).
 */
const route = useRoute();
const router = useRouter();

const PAGE_SIZE = 12;

function readParam(name: string): string | null {
  const raw = route.query[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === 'string' && value !== '' ? value : null;
}

const categorySlug = computed(() => readParam('categoria'));

const sort = computed<ProductSort>(() => {
  const raw = readParam('sort');
  return raw !== null && isProductSort(raw) ? raw : 'destacados';
});

const page = computed(() => {
  const parsed = Number.parseInt(readParam('page') ?? '1', 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
});

function updateQuery(patch: Record<string, string | null>): void {
  const query: Record<string, string> = {};
  for (const [key, value] of Object.entries({ ...route.query, ...patch })) {
    const single = Array.isArray(value) ? value[0] : value;
    if (typeof single === 'string' && single !== '') query[key] = single;
  }
  void router.push({ path: '/catalogo', query });
}

const { data: categories } = useAsync((signal) => fetchCategories(signal));

const {
  data: pageData,
  error: productsError,
  loading: productsLoading,
  run: loadProducts,
} = useAsync((signal) =>
  fetchProducts(
    {
      category: categorySlug.value ?? undefined,
      sort: sort.value,
      page: page.value,
      pageSize: PAGE_SIZE,
    },
    signal,
  ),
);

watch([categorySlug, sort, page], () => {
  void loadProducts();
});

const products = computed(() => pageData.value?.items ?? []);
const totalPages = computed(() => pageData.value?.totalPages ?? 0);
const total = computed(() => pageData.value?.total ?? 0);

const activeCategory = computed(() =>
  (categories.value ?? []).find((category) => category.slug === categorySlug.value),
);

const heading = computed(() => activeCategory.value?.name ?? 'Todo el catálogo');
</script>

<template>
  <AppContainer class="catalog">
    <header class="catalog__header">
      <p class="rt-eyebrow">Catálogo</p>
      <h1>{{ heading }}</h1>
      <p v-if="activeCategory?.description" class="catalog__description">
        {{ activeCategory.description }}
      </p>
    </header>

    <div class="catalog__controls">
      <CategoryFilter
        :categories="categories ?? []"
        :model-value="categorySlug"
        @update:model-value="updateQuery({ categoria: $event, page: null })"
      />
      <SortSelect
        :model-value="sort"
        @update:model-value="updateQuery({ sort: $event, page: null })"
      />
    </div>

    <p v-if="!productsLoading && total > 0" class="catalog__count" aria-live="polite">
      {{ total }} {{ total === 1 ? 'producto' : 'productos' }}
    </p>

    <ProductGridSkeleton v-if="productsLoading" :count="PAGE_SIZE" />

    <StateMessage
      v-else-if="productsError !== null"
      tone="error"
      title="No pudimos cargar el catálogo"
      :description="productsError.message"
      :on-retry="loadProducts"
    />

    <StateMessage
      v-else-if="products.length === 0"
      title="No encontramos productos en esta categoría"
      description="Prueba con otra categoría o mira el catálogo completo."
    >
      <button
        type="button"
        class="catalog__reset"
        @click="updateQuery({ categoria: null, page: null })"
      >
        Ver todo el catálogo
      </button>
    </StateMessage>

    <template v-else>
      <ul class="catalog__grid">
        <li v-for="product in products" :key="product.id">
          <ProductCard :product="product" />
        </li>
      </ul>

      <PaginationNav
        :page="page"
        :total-pages="totalPages"
        @update:page="updateQuery({ page: String($event) })"
      />
    </template>
  </AppContainer>
</template>

<style scoped>
.catalog {
  padding-block: var(--rt-space-8) var(--rt-space-10);
}

.catalog__header {
  margin-bottom: var(--rt-space-6);
}

.catalog__description {
  margin-top: var(--rt-space-3);
  max-width: 60ch;
  color: var(--rt-color-text-muted);
}

.catalog__controls {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-4);
  padding-bottom: var(--rt-space-5);
  border-bottom: 1px solid var(--rt-border-subtle);
}

.catalog__count {
  margin-block: var(--rt-space-4);
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}

.catalog__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: var(--rt-space-8) var(--rt-space-5);
}

.catalog__reset {
  border: 1px solid var(--rt-color-primary);
  border-radius: var(--rt-radius-pill);
  background: transparent;
  color: var(--rt-color-primary);
  padding: var(--rt-space-3) var(--rt-space-6);
}

@media (min-width: 900px) {
  .catalog__controls {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}
</style>
