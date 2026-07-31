<script setup lang="ts">
import { formatCop } from '@ritualee/shared';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import QtyStepper from './QtyStepper.vue';
import type { CartItem } from '@/types/cart';

const props = withDefaults(defineProps<{ item: CartItem; unavailable?: boolean }>(), {
  unavailable: false,
});

const emit = defineEmits<{
  'update:qty': [value: number];
  remove: [];
}>();

const subtotal = computed(() => props.item.qty * props.item.unitPriceCop);

/** «M · Rosa palo», o solo lo que exista. */
const attributes = computed(() =>
  [props.item.sizeLabel, props.item.colorName]
    .filter((value): value is string => value !== null && value !== '')
    .join(' · '),
);
</script>

<template>
  <article class="line" :class="{ 'line--unavailable': unavailable }">
    <RouterLink :to="`/producto/${item.productSlug}`" class="line__media">
      <img
        v-if="item.imageUrl !== null"
        :src="item.imageUrl"
        :alt="item.productName"
        width="80"
        height="100"
        loading="lazy"
      />
      <span v-else class="line__placeholder" aria-hidden="true" />
    </RouterLink>

    <div class="line__body">
      <RouterLink :to="`/producto/${item.productSlug}`" class="line__name">
        {{ item.productName }}
      </RouterLink>
      <p v-if="attributes !== ''" class="line__attributes">{{ attributes }}</p>
      <p class="line__unit rt-price">{{ formatCop(item.unitPriceCop) }} c/u</p>

      <p v-if="unavailable" class="line__alert" role="status">
        Ya no está disponible. Quítalo para continuar.
      </p>
    </div>

    <div class="line__controls">
      <QtyStepper
        :model-value="item.qty"
        :label="`Cantidad de ${item.productName}`"
        @update:model-value="emit('update:qty', $event)"
      />
      <p class="line__subtotal rt-price">{{ formatCop(subtotal) }}</p>
      <button type="button" class="line__remove" @click="emit('remove')">
        Quitar
        <span class="rt-visually-hidden">{{ item.productName }}</span>
      </button>
    </div>
  </article>
</template>

<style scoped>
.line {
  display: grid;
  grid-template-columns: 80px 1fr;
  gap: var(--rt-space-4);
  padding-block: var(--rt-space-5);
  border-bottom: 1px solid var(--rt-border-subtle);
}

.line--unavailable {
  /* Se marca con borde + texto, no solo con color (no depende de la vista). */
  border-left: 3px solid var(--rt-color-danger);
  padding-left: var(--rt-space-3);
}

.line__media img,
.line__placeholder {
  display: block;
  width: 80px;
  height: 100px;
  object-fit: cover;
  border-radius: var(--rt-radius-sm);
  background: var(--rt-surface-soft);
}

.line__body {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-1);
}

.line__name {
  font-family: var(--rt-font-display);
  font-size: var(--rt-text-lg);
  color: var(--rt-color-text);
  text-decoration: none;
}

.line__name:hover {
  color: var(--rt-color-primary);
}

.line__attributes,
.line__unit {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}

.line__alert {
  margin-top: var(--rt-space-2);
  font-size: var(--rt-text-sm);
  color: var(--rt-color-danger);
}

.line__controls {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rt-space-4);
}

.line__subtotal {
  font-size: var(--rt-text-base);
  margin-right: auto;
}

.line__remove {
  border: 0;
  background: transparent;
  color: var(--rt-color-primary);
  font-size: var(--rt-text-sm);
  text-decoration: underline;
  padding: var(--rt-space-1);
}

.line__remove:hover {
  color: var(--rt-color-primary-hover);
}

@media (min-width: 700px) {
  .line {
    grid-template-columns: 80px 1fr auto;
    align-items: start;
  }

  .line__controls {
    grid-column: auto;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--rt-space-2);
  }

  .line__subtotal {
    margin-right: 0;
  }
}
</style>
