<script setup lang="ts">
import { computed, useId } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: number;
    min?: number;
    max?: number;
    label?: string;
    disabled?: boolean;
  }>(),
  { min: 1, max: 99, label: 'Cantidad', disabled: false },
);

const emit = defineEmits<{ 'update:modelValue': [value: number] }>();

const id = useId();

const canDecrease = computed(() => !props.disabled && props.modelValue > props.min);
const canIncrease = computed(() => !props.disabled && props.modelValue < props.max);

function commit(value: number): void {
  if (!Number.isFinite(value)) return;
  emit('update:modelValue', Math.min(props.max, Math.max(props.min, Math.trunc(value))));
}

function onInput(event: Event): void {
  commit(Number.parseInt((event.target as HTMLInputElement).value, 10));
}
</script>

<template>
  <div class="stepper">
    <label class="rt-visually-hidden" :for="id">{{ label }}</label>

    <button
      type="button"
      class="stepper__button"
      :disabled="!canDecrease"
      @click="commit(modelValue - 1)"
    >
      <span aria-hidden="true">−</span>
      <span class="rt-visually-hidden">Quitar uno</span>
    </button>

    <input
      :id="id"
      class="stepper__input"
      type="number"
      inputmode="numeric"
      :value="modelValue"
      :min="min"
      :max="max"
      :disabled="disabled"
      @change="onInput"
    />

    <button
      type="button"
      class="stepper__button"
      :disabled="!canIncrease"
      @click="commit(modelValue + 1)"
    >
      <span aria-hidden="true">+</span>
      <span class="rt-visually-hidden">Añadir uno</span>
    </button>
  </div>
</template>

<style scoped>
.stepper {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-pill);
  overflow: hidden;
}

.stepper__button {
  width: 40px;
  height: 40px;
  border: 0;
  background: transparent;
  color: var(--rt-color-primary);
  font-size: var(--rt-text-lg);
  line-height: 1;
}

.stepper__button:hover:not(:disabled) {
  background: var(--rt-surface-soft);
}

.stepper__button:disabled {
  opacity: 0.4;
}

.stepper__input {
  width: 52px;
  border: 0;
  border-inline: 1px solid var(--rt-border);
  padding: var(--rt-space-2);
  text-align: center;
  font-variant-numeric: tabular-nums;
  background: var(--rt-white);
  /* Se ocultan las flechas nativas: ya hay botones accesibles. */
  appearance: textfield;
  -moz-appearance: textfield;
}

.stepper__input::-webkit-outer-spin-button,
.stepper__input::-webkit-inner-spin-button {
  appearance: none;
  margin: 0;
}
</style>
