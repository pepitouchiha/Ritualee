<script setup lang="ts">
import type { ProductDetailDto, ProductVariantDto } from '@ritualee/shared';
import { computed, ref, watch } from 'vue';

import ColorSwatch from './ColorSwatch.vue';
import SizePicker from './SizePicker.vue';

const props = defineProps<{ product: ProductDetailDto }>();

const emit = defineEmits<{
  'update:variant': [variant: ProductVariantDto | null];
  'update:colorId': [colorId: string | null];
}>();

const selectedColorId = ref<string | null>(null);
const selectedSizeId = ref<string | null>(null);

/**
 * `product.isSoldOut` ya viene calculado como EFECTIVO por el backend (D1).
 * El frontend nunca recalcula esa regla: solo usa `variant.isSoldOut` para
 * deshabilitar opciones sueltas del selector.
 */
const productSoldOut = computed(() => props.product.isSoldOut);

function variantFor(colorId: string | null, sizeId: string | null): ProductVariantDto | null {
  if (colorId === null || sizeId === null) return null;
  return (
    props.product.variants.find(
      (variant) => variant.color.id === colorId && variant.size.id === sizeId,
    ) ?? null
  );
}

/**
 * Colores sin NINGUNA variante disponible, en ninguna talla.
 *
 * El color es el eje principal de navegacion, asi que no se apaga solo porque
 * la talla que hay elegida ahora mismo no exista en el: en ese caso se deja
 * elegir y es la talla la que se limpia (ver `selectColor`). Apagarlo obligaba
 * a deseleccionar la talla para poder mirar otro color.
 */
const unavailableColorIds = computed(() =>
  props.product.colors
    .filter(
      (color) =>
        !props.product.variants.some(
          (variant) => variant.color.id === color.id && !variant.isSoldOut,
        ),
    )
    .map((color) => color.id),
);

/** Colores cuya variante en la talla elegida existe pero esta agotada. */
const soldOutColorIds = computed(() =>
  props.product.colors
    .filter((color) => {
      const variant = variantFor(color.id, selectedSizeId.value);
      return variant !== null && variant.isSoldOut;
    })
    .map((color) => color.id),
);

const unavailableSizeIds = computed(() => {
  if (selectedColorId.value === null) return [];
  return props.product.sizes
    .filter((size) => variantFor(selectedColorId.value, size.id) === null)
    .map((size) => size.id);
});

const soldOutSizeIds = computed(() =>
  props.product.sizes
    .filter((size) => {
      const variant = variantFor(selectedColorId.value, size.id);
      return variant !== null && variant.isSoldOut;
    })
    .map((size) => size.id),
);

const selectedVariant = computed(() => variantFor(selectedColorId.value, selectedSizeId.value));

/**
 * `soldOutColorIds` NO entra aqui: solo aporta el tachado. Un color agotado en
 * la talla actual sigue siendo elegible porque puede tener otras tallas.
 */
function isColorDisabled(colorId: string): boolean {
  return unavailableColorIds.value.includes(colorId);
}

function selectColor(colorId: string): void {
  if (isColorDisabled(colorId)) return;
  selectedColorId.value = colorId;
  // Si la talla elegida no existe con el color nuevo, se limpia.
  if (variantFor(colorId, selectedSizeId.value) === null) {
    selectedSizeId.value = null;
  }
}

watch(selectedVariant, (variant) => {
  emit('update:variant', variant !== null && !variant.isSoldOut ? variant : null);
});

watch(selectedColorId, (colorId) => emit('update:colorId', colorId));

defineExpose({ selectedVariant });
</script>

<template>
  <div class="selector" :class="{ 'selector--disabled': productSoldOut }">
    <p v-if="productSoldOut" class="selector__sold-out rt-badge">Agotado</p>

    <fieldset class="selector__group" :disabled="productSoldOut">
      <legend class="selector__legend">Color</legend>
      <div class="selector__colors">
        <button
          v-for="color in product.colors"
          :key="color.id"
          type="button"
          class="selector__color"
          :class="{ 'selector__color--sold-out': soldOutColorIds.includes(color.id) }"
          :aria-pressed="selectedColorId === color.id"
          :aria-disabled="isColorDisabled(color.id) ? 'true' : undefined"
          :disabled="isColorDisabled(color.id)"
          @click="selectColor(color.id)"
        >
          <ColorSwatch :color="color" size="lg" />
          <span class="selector__color-name">{{ color.name }}</span>
        </button>
      </div>
    </fieldset>

    <SizePicker
      class="selector__group"
      :sizes="product.sizes"
      :model-value="selectedSizeId"
      :unavailable-ids="unavailableSizeIds"
      :sold-out-ids="soldOutSizeIds"
      :disabled="productSoldOut"
      @update:model-value="selectedSizeId = $event"
    />

    <p class="selector__status" aria-live="polite">
      <template v-if="productSoldOut">Este producto está agotado por ahora.</template>
      <template v-else-if="selectedVariant !== null && selectedVariant.isSoldOut">
        Esa combinación está agotada. Prueba con otra talla o color.
      </template>
      <template v-else-if="selectedVariant !== null">
        Seleccionaste {{ selectedVariant.size.label }} · {{ selectedVariant.color.name }}.
      </template>
      <template v-else>Elige color y talla para continuar.</template>
    </p>
  </div>
</template>

<style scoped>
.selector {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-5);
}

.selector__sold-out {
  align-self: flex-start;
  background: var(--rt-rose-100);
  color: var(--rt-wine-600);
}

.selector__group {
  border: 0;
  padding: 0;
  margin: 0;
}

.selector__legend {
  padding: 0;
  margin-bottom: var(--rt-space-3);
  font-size: var(--rt-text-sm);
  letter-spacing: var(--rt-tracking-wide);
  color: var(--rt-color-text-muted);
}

.selector__colors {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rt-space-2);
}

.selector__color {
  display: inline-flex;
  align-items: center;
  gap: var(--rt-space-2);
  padding: var(--rt-space-2) var(--rt-space-4) var(--rt-space-2) var(--rt-space-2);
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-pill);
  background: var(--rt-white);
  color: var(--rt-color-text);
  font-size: var(--rt-text-sm);
}

.selector__color:hover:not(:disabled) {
  border-color: var(--rt-color-primary);
}

.selector__color[aria-pressed='true'] {
  border-color: var(--rt-color-primary);
  box-shadow: inset 0 0 0 1px var(--rt-color-primary);
}

.selector__color:disabled {
  opacity: 0.45;
}

.selector__color--sold-out .selector__color-name {
  text-decoration: line-through;
}

.selector__status {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
  min-height: 1.5em;
}
</style>
