<script setup lang="ts">
import BaseButton from './BaseButton.vue';

/**
 * Bloque unico para los estados de error y vacio del storefront.
 * Existe para que ninguna vista se deje un estado sin cubrir (FE-4/FE-5/FE-6).
 */
withDefaults(
  defineProps<{
    title: string;
    description?: string;
    /** Si viene, se muestra un boton que reintenta la carga. */
    onRetry?: (() => void) | null;
    retryLabel?: string;
    tone?: 'neutral' | 'error';
  }>(),
  { description: undefined, onRetry: null, retryLabel: 'Reintentar', tone: 'neutral' },
);
</script>

<template>
  <div class="state rt-state" :role="tone === 'error' ? 'alert' : undefined">
    <p class="state__title rt-display">{{ title }}</p>
    <p v-if="description !== undefined" class="state__description">{{ description }}</p>

    <div v-if="onRetry !== null || $slots.default" class="state__actions">
      <BaseButton v-if="onRetry !== null" variant="secondary" @click="onRetry()">
        {{ retryLabel }}
      </BaseButton>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.state__title {
  font-size: var(--rt-text-xl);
  color: var(--rt-color-text);
}

.state__description {
  margin-top: var(--rt-space-2);
  color: var(--rt-color-text-muted);
}

.state__actions {
  display: flex;
  justify-content: center;
  gap: var(--rt-space-3);
  margin-top: var(--rt-space-5);
}
</style>
