<script setup lang="ts">
import type { ProductVariantDto } from '@ritualee/shared';
import { formatCop } from '@ritualee/shared';
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

import BaseButton from '@/components/common/BaseButton.vue';
import StateMessage from '@/components/common/StateMessage.vue';
import AppContainer from '@/components/layout/AppContainer.vue';
import ProductGallery from '@/components/storefront/ProductGallery.vue';
import QtyStepper from '@/components/storefront/QtyStepper.vue';
import VariantSelector from '@/components/storefront/VariantSelector.vue';
import { useAsync } from '@/composables/useAsync';
import { toCartItem } from '@/composables/useCart';
import { fetchProductBySlug } from '@/services/catalog.service';
import { useCartStore } from '@/stores/cart';
import { useToastStore } from '@/stores/toast';

const route = useRoute();
const cart = useCartStore();
const toast = useToastStore();

const slug = computed(() => String(route.params.slug ?? ''));

const {
  data: product,
  error,
  loading,
  run: reload,
} = useAsync((signal) => fetchProductBySlug(slug.value, signal));

watch(slug, () => {
  selectedVariant.value = null;
  selectedColorId.value = null;
  qty.value = 1;
  void reload();
});

const selectedVariant = ref<ProductVariantDto | null>(null);
const selectedColorId = ref<string | null>(null);
const qty = ref(1);

const notFound = computed(() => error.value?.code === 'NOT_FOUND');
const canAdd = computed(() => selectedVariant.value !== null && product.value?.isSoldOut !== true);

function addToCart(): void {
  const current = product.value;
  const variant = selectedVariant.value;
  if (current === null || variant === null) return;

  cart.add(toCartItem(current, variant, qty.value));
  toast.success(`${current.name} (${variant.size.label} · ${variant.color.name}) va al carrito`, {
    actionLabel: 'Ver carrito',
    actionTo: '/carrito',
  });
}

watch(product, (value) => {
  document.title = value === null ? 'Producto' : `${value.name} · Ritualeé`;
});
</script>

<template>
  <AppContainer class="product">
    <div v-if="loading" class="product__loading" role="status">
      <span class="rt-visually-hidden">Cargando producto…</span>
      <div class="rt-skeleton product__skeleton-media" aria-hidden="true" />
      <div class="product__skeleton-text" aria-hidden="true">
        <div class="rt-skeleton product__skeleton-line" />
        <div class="rt-skeleton product__skeleton-line product__skeleton-line--short" />
      </div>
    </div>

    <StateMessage
      v-else-if="notFound"
      title="No encontramos este producto"
      description="Puede que ya no esté disponible o que el enlace esté mal escrito."
    >
      <BaseButton to="/catalogo" variant="secondary">Ir al catálogo</BaseButton>
    </StateMessage>

    <StateMessage
      v-else-if="error !== null"
      tone="error"
      title="No pudimos cargar el producto"
      :description="error.message"
      :on-retry="reload"
    />

    <div v-else-if="product !== null" class="product__layout">
      <ProductGallery
        :images="product.images"
        :product-name="product.name"
        :color-id="selectedColorId"
      />

      <div class="product__info">
        <nav class="product__breadcrumb" aria-label="Miga de pan">
          <RouterLink to="/catalogo">Catálogo</RouterLink>
          <span aria-hidden="true">/</span>
          <RouterLink :to="{ path: '/catalogo', query: { categoria: product.category.slug } }">
            {{ product.category.name }}
          </RouterLink>
        </nav>

        <h1 class="product__name">{{ product.name }}</h1>
        <p class="product__price rt-price">{{ formatCop(product.priceCop) }}</p>

        <p v-if="product.shortDescription !== null" class="product__short">
          {{ product.shortDescription }}
        </p>

        <VariantSelector
          :product="product"
          @update:variant="selectedVariant = $event"
          @update:color-id="selectedColorId = $event"
        />

        <div class="product__actions">
          <QtyStepper v-model="qty" :disabled="!canAdd" />
          <BaseButton v-if="product.isSoldOut" disabled size="lg">Agotado</BaseButton>
          <BaseButton v-else size="lg" :disabled="!canAdd" @click="addToCart">
            Añadir al carrito
          </BaseButton>
        </div>

        <section v-if="product.description !== null" class="product__block">
          <h2 class="product__block-title">Descripción</h2>
          <p>{{ product.description }}</p>
        </section>

        <section v-if="product.composition !== null" class="product__block">
          <h2 class="product__block-title">Composición</h2>
          <p>{{ product.composition }}</p>
        </section>

        <section v-if="product.careInstructions !== null" class="product__block">
          <h2 class="product__block-title">Cuidados</h2>
          <p>{{ product.careInstructions }}</p>
        </section>
      </div>
    </div>
  </AppContainer>
</template>

<style scoped>
.product {
  padding-block: var(--rt-space-8) var(--rt-space-10);
}

.product__loading,
.product__layout {
  display: grid;
  gap: var(--rt-space-8);
}

.product__skeleton-media {
  aspect-ratio: 4 / 5;
}

.product__skeleton-text {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-3);
}

.product__skeleton-line {
  height: 20px;
}

.product__skeleton-line--short {
  width: 40%;
}

.product__info {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-5);
}

.product__breadcrumb {
  display: flex;
  gap: var(--rt-space-2);
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}

.product__breadcrumb a {
  text-decoration: none;
}

.product__name {
  font-size: var(--rt-text-3xl);
}

.product__price {
  font-size: var(--rt-text-xl);
  color: var(--rt-color-primary);
}

.product__short {
  max-width: 56ch;
  color: var(--rt-color-text-muted);
}

.product__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rt-space-3);
  padding-block: var(--rt-space-3);
}

.product__block {
  padding-top: var(--rt-space-4);
  border-top: 1px solid var(--rt-border-subtle);
}

.product__block-title {
  font-family: var(--rt-font-body);
  font-size: var(--rt-text-sm);
  letter-spacing: var(--rt-tracking-wider);
  text-transform: uppercase;
  color: var(--rt-color-text-muted);
  margin-bottom: var(--rt-space-2);
}

@media (min-width: 900px) {
  .product__loading,
  .product__layout {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--rt-space-9);
  }
}
</style>
