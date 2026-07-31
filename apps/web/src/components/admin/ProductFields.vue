<script setup lang="ts">
import type { CategoryDto, ValidationDetail } from '@ritualee/shared';
import { computed, useId } from 'vue';

import PriceInput from './PriceInput.vue';
import BaseInput from '@/components/common/BaseInput.vue';

export interface ProductFormModel {
  categoryId: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  composition: string;
  careInstructions: string;
  priceCop: number;
  isPublished: boolean;
}

const props = defineProps<{
  modelValue: ProductFormModel;
  categories: CategoryDto[];
  /** Errores de campo devueltos por el servidor (`VALIDATION_ERROR`). */
  serverErrors?: ValidationDetail[];
  disabled?: boolean;
}>();

const emit = defineEmits<{ 'update:modelValue': [value: ProductFormModel] }>();

const categoryId = useId();

function patch<K extends keyof ProductFormModel>(key: K, value: ProductFormModel[K]): void {
  emit('update:modelValue', { ...props.modelValue, [key]: value });
}

/** Primer error del servidor para un campo, si lo hay. */
function serverError(path: string): string | null {
  return props.serverErrors?.find((detail) => detail.path === path)?.message ?? null;
}

/**
 * Validacion de cliente: refleja las reglas del servidor para dar feedback
 * inmediato, pero NO las sustituye. Los errores del backend siempre se muestran.
 */
const nameError = computed(() => {
  const value = props.modelValue.name.trim();
  if (value === '') return 'El nombre es obligatorio.';
  if (value.length < 2 || value.length > 120) return 'Entre 2 y 120 caracteres.';
  return serverError('name');
});

const shortDescriptionError = computed(() => {
  if (props.modelValue.shortDescription.length > 200) return 'Máximo 200 caracteres.';
  return serverError('shortDescription');
});

const priceError = computed(() => {
  if (props.modelValue.priceCop < 0) return 'El precio no puede ser negativo.';
  return serverError('priceCop');
});

const categoryError = computed(() =>
  props.modelValue.categoryId === '' ? 'Elige una categoría.' : serverError('categoryId'),
);
</script>

<template>
  <div class="fields">
    <div class="rt-field">
      <label class="rt-label" :for="categoryId">Categoría <span aria-hidden="true">*</span></label>
      <select
        :id="categoryId"
        class="rt-control"
        :value="modelValue.categoryId"
        :disabled="disabled"
        :aria-invalid="categoryError !== null ? 'true' : undefined"
        @change="patch('categoryId', ($event.target as HTMLSelectElement).value)"
      >
        <option value="" disabled>Elige una categoría…</option>
        <option v-for="category in categories" :key="category.id" :value="category.id">
          {{ category.name }}
        </option>
      </select>
      <p v-if="categoryError !== null" class="rt-error-text">{{ categoryError }}</p>
    </div>

    <BaseInput
      label="Nombre"
      required
      :model-value="modelValue.name"
      :error="nameError"
      :disabled="disabled"
      :maxlength="120"
      @update:model-value="patch('name', $event)"
    />

    <BaseInput
      label="Slug (opcional)"
      hint="Si lo dejas vacío se genera desde el nombre. Si ya existe, el servidor devuelve un conflicto."
      :model-value="modelValue.slug"
      :error="serverError('slug')"
      :disabled="disabled"
      @update:model-value="patch('slug', $event)"
    />

    <PriceInput
      :model-value="modelValue.priceCop"
      :error="priceError"
      :disabled="disabled"
      @update:model-value="patch('priceCop', $event)"
    />

    <BaseInput
      label="Descripción corta"
      hint="Máximo 200 caracteres. Se ve en la tarjeta del catálogo."
      multiline
      :rows="2"
      :maxlength="200"
      :model-value="modelValue.shortDescription"
      :error="shortDescriptionError"
      :disabled="disabled"
      @update:model-value="patch('shortDescription', $event)"
    />

    <BaseInput
      label="Descripción"
      multiline
      :model-value="modelValue.description"
      :error="serverError('description')"
      :disabled="disabled"
      @update:model-value="patch('description', $event)"
    />

    <BaseInput
      label="Composición"
      hint="Ej.: 100% satín de poliéster."
      :model-value="modelValue.composition"
      :error="serverError('composition')"
      :disabled="disabled"
      @update:model-value="patch('composition', $event)"
    />

    <BaseInput
      label="Cuidados"
      multiline
      :rows="3"
      :model-value="modelValue.careInstructions"
      :error="serverError('careInstructions')"
      :disabled="disabled"
      @update:model-value="patch('careInstructions', $event)"
    />

    <label class="fields__check">
      <input
        type="checkbox"
        :checked="modelValue.isPublished"
        :disabled="disabled"
        @change="patch('isPublished', ($event.target as HTMLInputElement).checked)"
      />
      <span>Publicado (visible en el catálogo)</span>
    </label>
  </div>
</template>

<style scoped>
.fields {
  display: grid;
  gap: var(--rt-space-4);
}

.fields__check {
  display: flex;
  align-items: center;
  gap: var(--rt-space-2);
  font-size: var(--rt-text-sm);
}
</style>
