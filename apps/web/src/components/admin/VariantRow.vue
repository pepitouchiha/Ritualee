<script setup lang="ts">
import type { ColorDto, ProductVariantDto, SizeDto } from '@ritualee/shared';
import { computed, ref, watch } from 'vue';

import SoldOutSwitch from './SoldOutSwitch.vue';
import { groupSizes } from '@/composables/useSizeOptions';
import { setVariantSoldOut, updateVariant } from '@/services/admin.service';
import { ApiClientError } from '@/services/http';

const props = defineProps<{
  variant: ProductVariantDto;
  /** Tallas ya filtradas por el grupo de la categoria (D9). */
  sizes: SizeDto[];
  colors: ColorDto[];
  disabled?: boolean;
}>();

const emit = defineEmits<{ changed: []; 'request-delete': [] }>();

const sizeBuckets = computed(() => groupSizes(props.sizes));

const sizeId = ref(props.variant.size.id);
const colorId = ref(props.variant.color.id);
const sku = ref(props.variant.sku ?? '');
const soldOut = ref(props.variant.isSoldOut);
const rowError = ref<string | null>(null);
const saving = ref(false);

watch(
  () => props.variant,
  (variant) => {
    sizeId.value = variant.size.id;
    colorId.value = variant.color.id;
    sku.value = variant.sku ?? '';
    soldOut.value = variant.isSoldOut;
  },
);

/** Guarda talla/color/SKU. El 409 del servidor se muestra sobre la fila. */
async function save(): Promise<void> {
  rowError.value = null;
  saving.value = true;

  try {
    await updateVariant(props.variant.id, {
      sizeId: sizeId.value,
      colorId: colorId.value,
      sku: sku.value.trim() === '' ? null : sku.value.trim(),
    });
    emit('changed');
  } catch (cause) {
    // Revertir a lo que sigue siendo verdad en el servidor.
    sizeId.value = props.variant.size.id;
    colorId.value = props.variant.color.id;
    sku.value = props.variant.sku ?? '';
    rowError.value =
      cause instanceof ApiClientError ? cause.message : 'No pudimos guardar la variante.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <tr class="row" :class="{ 'row--error': rowError !== null }">
    <td>
      <label class="rt-visually-hidden" :for="`size-${variant.id}`">Talla</label>
      <select
        :id="`size-${variant.id}`"
        v-model="sizeId"
        class="rt-control row__control"
        :disabled="disabled || saving"
        @change="save"
      >
        <optgroup v-for="bucket in sizeBuckets" :key="bucket.group" :label="bucket.label">
          <option v-for="size in bucket.sizes" :key="size.id" :value="size.id">
            {{ size.label }}
          </option>
        </optgroup>
      </select>
    </td>

    <td>
      <label class="rt-visually-hidden" :for="`color-${variant.id}`">Color</label>
      <select
        :id="`color-${variant.id}`"
        v-model="colorId"
        class="rt-control row__control"
        :disabled="disabled || saving"
        @change="save"
      >
        <option v-for="color in colors" :key="color.id" :value="color.id">{{ color.name }}</option>
      </select>
    </td>

    <td>
      <label class="rt-visually-hidden" :for="`sku-${variant.id}`">SKU</label>
      <input
        :id="`sku-${variant.id}`"
        v-model="sku"
        class="rt-control row__control"
        type="text"
        placeholder="Opcional"
        :disabled="disabled || saving"
        @change="save"
      />
    </td>

    <td>
      <SoldOutSwitch
        v-model="soldOut"
        scope="variant"
        :show-hint="false"
        :disabled="disabled"
        :save="(value: boolean) => setVariantSoldOut(variant.id, { isSoldOut: value })"
        @error="rowError = $event"
      />
    </td>

    <td class="row__actions">
      <button
        type="button"
        class="row__delete"
        :disabled="disabled || saving"
        @click="emit('request-delete')"
      >
        Eliminar
      </button>
    </td>
  </tr>

  <tr v-if="rowError !== null" class="row__error-row">
    <td colspan="5">
      <p class="row__error" role="alert">{{ rowError }}</p>
    </td>
  </tr>
</template>

<style scoped>
.row__control {
  width: auto;
  min-width: 120px;
  padding: var(--rt-space-2);
}

.row__actions {
  text-align: end;
}

.row__delete {
  border: 0;
  background: transparent;
  color: var(--rt-color-danger);
  text-decoration: underline;
  font-size: var(--rt-text-sm);
  padding: 0;
}

.row--error td {
  border-bottom-color: var(--rt-color-danger);
}

.row__error-row td {
  padding-top: 0;
}

.row__error {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-danger);
}
</style>
