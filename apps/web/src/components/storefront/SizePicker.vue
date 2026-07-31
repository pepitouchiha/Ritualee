<script setup lang="ts">
import type { SizeDto } from '@ritualee/shared';

const props = withDefaults(
  defineProps<{
    sizes: SizeDto[];
    modelValue: string | null;
    /** Tallas sin ninguna variante para el color elegido: no existen. */
    unavailableIds?: string[];
    /** Tallas que existen pero estan agotadas: se tachan. */
    soldOutIds?: string[];
    legend?: string;
    /** Apaga el grupo entero (producto agotado). */
    disabled?: boolean;
  }>(),
  { unavailableIds: () => [], soldOutIds: () => [], legend: 'Talla', disabled: false },
);

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

function isDisabled(size: SizeDto): boolean {
  return props.unavailableIds.includes(size.id) || props.soldOutIds.includes(size.id);
}

function select(size: SizeDto): void {
  if (isDisabled(size)) return;
  emit('update:modelValue', size.id);
}
</script>

<template>
  <fieldset class="picker" :disabled="disabled">
    <legend class="picker__legend">{{ legend }}</legend>
    <div class="picker__options">
      <button
        v-for="size in sizes"
        :key="size.id"
        type="button"
        class="picker__option"
        :class="{ 'picker__option--sold-out': soldOutIds.includes(size.id) }"
        :aria-pressed="modelValue === size.id"
        :aria-disabled="isDisabled(size) ? 'true' : undefined"
        :disabled="isDisabled(size)"
        @click="select(size)"
      >
        {{ size.code }}
        <span v-if="soldOutIds.includes(size.id)" class="rt-visually-hidden">(agotada)</span>
        <span v-else-if="unavailableIds.includes(size.id)" class="rt-visually-hidden">
          (no disponible en este color)
        </span>
      </button>
    </div>
  </fieldset>
</template>

<style scoped>
.picker {
  border: 0;
  padding: 0;
  margin: 0;
}

.picker__legend {
  padding: 0;
  margin-bottom: var(--rt-space-3);
  font-size: var(--rt-text-sm);
  letter-spacing: var(--rt-tracking-wide);
  color: var(--rt-color-text-muted);
}

.picker__options {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rt-space-2);
}

.picker__option {
  min-width: 52px;
  padding: var(--rt-space-2) var(--rt-space-4);
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-pill);
  background: var(--rt-white);
  color: var(--rt-color-text);
  font-size: var(--rt-text-sm);
  transition:
    background-color var(--rt-transition),
    border-color var(--rt-transition);
}

.picker__option:hover:not(:disabled) {
  border-color: var(--rt-color-primary);
}

.picker__option[aria-pressed='true'] {
  background: var(--rt-color-primary);
  border-color: var(--rt-color-primary);
  color: var(--rt-color-text-on-primary);
}

.picker__option:disabled {
  opacity: 0.45;
  background: var(--rt-surface-muted);
}

.picker__option--sold-out {
  text-decoration: line-through;
}
</style>
