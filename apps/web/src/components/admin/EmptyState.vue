<script setup lang="ts">
withDefaults(defineProps<{ title: string; description?: string }>(), { description: undefined });
</script>

<template>
  <div class="empty">
    <p class="empty__title">{{ title }}</p>
    <p v-if="description !== undefined" class="empty__description">{{ description }}</p>
    <div v-if="$slots.default" class="empty__actions">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty {
  padding: var(--rt-space-8) var(--rt-space-4);
  border: 1px dashed var(--rt-border);
  border-radius: var(--rt-radius-md);
  background: var(--rt-white);
  text-align: center;
}

.empty__title {
  font-size: var(--rt-text-lg);
  color: var(--rt-color-text);
}

.empty__description {
  margin-top: var(--rt-space-2);
  color: var(--rt-color-text-muted);
}

.empty__actions {
  margin-top: var(--rt-space-4);
  display: flex;
  justify-content: center;
  gap: var(--rt-space-3);
}
</style>
