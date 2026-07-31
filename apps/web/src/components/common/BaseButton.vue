<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';

import BaseSpinner from './BaseSpinner.vue';

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
    loading?: boolean;
    block?: boolean;
    /** Si viene, se renderiza como `RouterLink` en vez de `<button>`. */
    to?: RouteLocationRaw;
  }>(),
  {
    variant: 'primary',
    size: 'md',
    type: 'button',
    disabled: false,
    loading: false,
    block: false,
    to: undefined,
  },
);

defineEmits<{ click: [event: MouseEvent] }>();

const classes = computed(() => [
  'btn',
  `btn--${props.variant}`,
  `btn--${props.size}`,
  { 'btn--block': props.block, 'btn--loading': props.loading },
]);

const isDisabled = computed(() => props.disabled || props.loading);
</script>

<template>
  <RouterLink v-if="to !== undefined && !isDisabled" :to="to" :class="classes">
    <slot />
  </RouterLink>
  <button
    v-else
    :type="type"
    :class="classes"
    :disabled="isDisabled"
    :aria-busy="loading ? 'true' : undefined"
    @click="$emit('click', $event)"
  >
    <BaseSpinner v-if="loading" size="sm" />
    <slot />
  </button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--rt-space-2);
  border: 1px solid transparent;
  border-radius: var(--rt-radius-pill);
  font-family: var(--rt-font-body);
  letter-spacing: var(--rt-tracking-wide);
  text-decoration: none;
  text-align: center;
  transition:
    background-color var(--rt-transition),
    border-color var(--rt-transition),
    color var(--rt-transition);
}

.btn--sm {
  padding: var(--rt-space-2) var(--rt-space-4);
  font-size: var(--rt-text-sm);
}

.btn--md {
  padding: var(--rt-space-3) var(--rt-space-6);
  font-size: var(--rt-text-base);
}

.btn--lg {
  padding: var(--rt-space-4) var(--rt-space-7);
  font-size: var(--rt-text-lg);
}

.btn--block {
  display: flex;
  width: 100%;
}

/* Primario: fondo vino, texto blanco. Hover OSCURECE (nunca a rose-400). */
.btn--primary {
  background: var(--rt-color-primary);
  color: var(--rt-color-text-on-primary);
}

.btn--primary:hover:not(:disabled) {
  background: var(--rt-color-primary-hover);
  color: var(--rt-color-text-on-primary);
}

.btn--primary:active:not(:disabled) {
  background: var(--rt-color-primary-active);
}

.btn--secondary {
  background: transparent;
  border-color: var(--rt-color-primary);
  color: var(--rt-color-primary);
}

.btn--secondary:hover:not(:disabled) {
  background: var(--rt-surface-soft);
  color: var(--rt-color-primary-hover);
}

.btn--ghost {
  background: transparent;
  color: var(--rt-color-primary);
}

.btn--ghost:hover:not(:disabled) {
  background: var(--rt-surface-soft);
}

.btn--danger {
  background: var(--rt-color-danger);
  color: var(--rt-white);
}

.btn--danger:hover:not(:disabled) {
  background: #83182d;
  color: var(--rt-white);
}

.btn:disabled {
  opacity: 0.55;
}
</style>
