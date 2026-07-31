<script setup lang="ts">
withDefaults(
  defineProps<{
    /** Texto anunciado a lectores de pantalla. */
    label?: string;
    size?: 'sm' | 'md';
  }>(),
  { label: 'Cargando…', size: 'md' },
);
</script>

<template>
  <span class="spinner" :class="`spinner--${size}`" role="status">
    <span class="spinner__ring" aria-hidden="true" />
    <span class="rt-visually-hidden">{{ label }}</span>
  </span>
</template>

<style scoped>
.spinner {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.spinner__ring {
  display: block;
  border: 2px solid var(--rt-border);
  border-top-color: var(--rt-color-primary);
  border-radius: 50%;
  animation: spin 700ms linear infinite;
}

.spinner--sm .spinner__ring {
  width: 14px;
  height: 14px;
}

.spinner--md .spinner__ring {
  width: 22px;
  height: 22px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner__ring {
    animation-duration: 2s;
  }
}
</style>
