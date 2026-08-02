<script setup lang="ts">
import type { ProductListItemDto } from '@ritualee/shared';
import { formatCop } from '@ritualee/shared';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import isotype from '@/assets/brand/isotype.svg';

import ColorSwatch from './ColorSwatch.vue';

const props = defineProps<{ product: ProductListItemDto }>();

const image = computed(() => props.product.primaryImage);
/** Como maximo 5 swatches: mas de eso ensucia la tarjeta. */
const visibleColors = computed(() => props.product.colors.slice(0, 5));
const extraColors = computed(() => Math.max(0, props.product.colors.length - 5));
</script>

<template>
  <article class="card">
    <RouterLink class="card__link" :to="`/producto/${product.slug}`">
      <div class="card__media">
        <img
          v-if="image !== null"
          class="card__image"
          :src="image.thumbUrl"
          :alt="image.alt"
          :width="image.width"
          :height="image.height"
          loading="lazy"
          decoding="async"
        />
        <div
          v-else
          class="card__image card__image--placeholder rt-media-placeholder"
          :style="{ '--rt-icon': `url(${isotype})` }"
          aria-hidden="true"
        />

        <span v-if="product.isSoldOut" class="card__badge rt-badge">Agotado</span>
      </div>

      <h3 class="card__name">{{ product.name }}</h3>
    </RouterLink>

    <p v-if="product.shortDescription !== null" class="card__description">
      {{ product.shortDescription }}
    </p>

    <p class="card__price rt-price">{{ formatCop(product.priceCop) }}</p>

    <ul v-if="visibleColors.length > 0" class="card__colors">
      <li v-for="color in visibleColors" :key="color.id" class="card__color">
        <ColorSwatch :color="color" size="sm" />
        <span class="rt-visually-hidden">{{ color.name }}</span>
      </li>
      <li v-if="extraColors > 0" class="card__more">+{{ extraColors }}</li>
    </ul>
  </article>
</template>

<style scoped>
.card {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-2);
}

.card__link {
  color: inherit;
  text-decoration: none;
}

.card__media {
  position: relative;
  /* Proporcion 4:5 con foto a sangre, como pide el manual. */
  aspect-ratio: 4 / 5;
  overflow: hidden;
  border-radius: var(--rt-radius-md);
  background: var(--rt-surface-muted);
  margin-bottom: var(--rt-space-3);
}

.card__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--rt-transition);
}

.card__image--placeholder {
  background: var(--rt-surface-soft);
}

.card__link:hover .card__image {
  transform: scale(1.02);
}

/* Fondo rosa claro + texto vino (5.4:1). Nunca texto en rose-400. */
.card__badge {
  position: absolute;
  top: var(--rt-space-3);
  left: var(--rt-space-3);
  background: var(--rt-rose-100);
  color: var(--rt-wine-600);
}

.card__name {
  font-family: var(--rt-font-display);
  font-size: var(--rt-text-lg);
  font-weight: 400;
  letter-spacing: var(--rt-tracking-wide);
}

.card__description {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}

.card__price {
  font-size: var(--rt-text-base);
  color: var(--rt-color-text);
}

.card__colors {
  display: flex;
  align-items: center;
  gap: var(--rt-space-2);
}

.card__color {
  display: inline-flex;
}

.card__more {
  font-size: var(--rt-text-xs);
  color: var(--rt-color-text-muted);
}
</style>
