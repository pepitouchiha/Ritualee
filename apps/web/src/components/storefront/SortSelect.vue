<script setup lang="ts">
import { useId } from 'vue';

import type { ProductSort } from '@/services/catalog.service';

defineProps<{ modelValue: ProductSort }>();
const emit = defineEmits<{ 'update:modelValue': [value: ProductSort] }>();

const id = useId();

const OPTIONS: ReadonlyArray<{ value: ProductSort; label: string }> = [
  { value: 'destacados', label: 'Destacados' },
  { value: 'recientes', label: 'Más recientes' },
  { value: 'precio_asc', label: 'Precio: menor a mayor' },
  { value: 'precio_desc', label: 'Precio: mayor a menor' },
  { value: 'nombre', label: 'Nombre (A-Z)' },
];

function onChange(event: Event): void {
  emit('update:modelValue', (event.target as HTMLSelectElement).value as ProductSort);
}
</script>

<template>
  <div class="sort">
    <label class="sort__label" :for="id">Ordenar por</label>
    <select :id="id" class="rt-control sort__select" :value="modelValue" @change="onChange">
      <option v-for="option in OPTIONS" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
  </div>
</template>

<style scoped>
.sort {
  display: flex;
  align-items: center;
  gap: var(--rt-space-3);
}

.sort__label {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
  white-space: nowrap;
}

.sort__select {
  width: auto;
  min-width: 200px;
  padding-block: var(--rt-space-2);
}
</style>
