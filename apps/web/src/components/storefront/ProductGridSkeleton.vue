<script setup lang="ts">
withDefaults(defineProps<{ count?: number }>(), { count: 8 });
</script>

<template>
  <div class="skeleton-grid" role="status" aria-live="polite">
    <span class="rt-visually-hidden">Cargando productos…</span>
    <div v-for="index in count" :key="index" class="skeleton-card" aria-hidden="true">
      <div class="rt-skeleton skeleton-card__media" />
      <div class="rt-skeleton skeleton-card__line" />
      <div class="rt-skeleton skeleton-card__line skeleton-card__line--short" />
    </div>
  </div>
</template>

<style scoped>
.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: var(--rt-space-6);
}

.skeleton-card {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-2);
}

.skeleton-card__media {
  aspect-ratio: 4 / 5;
}

.skeleton-card__line {
  height: 14px;
}

.skeleton-card__line--short {
  width: 40%;
}
</style>
