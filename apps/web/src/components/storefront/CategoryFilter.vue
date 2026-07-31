<script setup lang="ts">
import type { CategoryDto } from '@ritualee/shared';

defineProps<{
  categories: CategoryDto[];
  /** Slug activo; `null` significa «todas». */
  modelValue: string | null;
}>();

defineEmits<{ 'update:modelValue': [value: string | null] }>();
</script>

<template>
  <nav class="filter" aria-label="Filtrar por categoría">
    <ul class="filter__list">
      <li>
        <button
          type="button"
          class="filter__chip"
          :aria-pressed="modelValue === null"
          @click="$emit('update:modelValue', null)"
        >
          Todo
        </button>
      </li>
      <li v-for="category in categories" :key="category.id">
        <button
          type="button"
          class="filter__chip"
          :aria-pressed="modelValue === category.slug"
          @click="$emit('update:modelValue', category.slug)"
        >
          {{ category.name }}
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.filter__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rt-space-2);
}

.filter__chip {
  padding: var(--rt-space-2) var(--rt-space-4);
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-pill);
  background: var(--rt-white);
  color: var(--rt-color-text);
  font-size: var(--rt-text-sm);
  letter-spacing: var(--rt-tracking-wide);
  transition:
    background-color var(--rt-transition),
    color var(--rt-transition);
}

.filter__chip:hover {
  background: var(--rt-surface-soft);
}

.filter__chip[aria-pressed='true'] {
  background: var(--rt-color-primary);
  border-color: var(--rt-color-primary);
  color: var(--rt-color-text-on-primary);
}
</style>
