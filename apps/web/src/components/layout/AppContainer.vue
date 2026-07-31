<script setup lang="ts">
withDefaults(defineProps<{ narrow?: boolean; as?: string }>(), { narrow: false, as: 'div' });
</script>

<template>
  <component :is="as" class="container" :class="{ 'container--narrow': narrow }">
    <slot />
  </component>
</template>

<style scoped>
.container {
  width: 100%;
  max-width: var(--rt-container);
  margin-inline: auto;
  padding-inline: var(--rt-space-4);
}

.container--narrow {
  max-width: var(--rt-container-narrow);
}

@media (min-width: 768px) {
  .container {
    padding-inline: var(--rt-space-6);
  }
}
</style>
