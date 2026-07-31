<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  isPublished: boolean;
  /** `effectiveSoldOut` del DTO admin: ya viene calculado por el backend (D1). */
  effectiveSoldOut: boolean;
}>();

const state = computed(() => {
  if (!props.isPublished) return { label: 'Borrador', tone: 'draft' } as const;
  if (props.effectiveSoldOut) return { label: 'Agotado', tone: 'sold-out' } as const;
  return { label: 'Publicado', tone: 'published' } as const;
});
</script>

<template>
  <span class="pill" :class="`pill--${state.tone}`">{{ state.label }}</span>
</template>

<style scoped>
.pill {
  display: inline-block;
  padding: 2px var(--rt-space-3);
  border-radius: var(--rt-radius-pill);
  font-size: var(--rt-text-xs);
  letter-spacing: var(--rt-tracking-wide);
  white-space: nowrap;
}

.pill--published {
  background: #e7f2ec;
  color: #245741;
}

.pill--draft {
  background: var(--rt-surface-muted);
  color: var(--rt-color-text-muted);
  box-shadow: inset 0 0 0 1px var(--rt-border-subtle);
}

/* Fondo rosa claro + texto vino: nunca texto en rose-400. */
.pill--sold-out {
  background: var(--rt-rose-100);
  color: var(--rt-wine-600);
}
</style>
