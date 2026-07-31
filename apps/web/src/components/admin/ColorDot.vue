<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{ hex: string; hexSecondary?: string | null; name?: string; size?: number }>(),
  { hexSecondary: null, name: undefined, size: 22 },
);

const background = computed(() =>
  props.hexSecondary === null || props.hexSecondary === ''
    ? props.hex
    : `linear-gradient(135deg, ${props.hex} 0 50%, ${props.hexSecondary} 50% 100%)`,
);
</script>

<template>
  <span
    class="dot"
    :style="{ background, width: `${size}px`, height: `${size}px` }"
    :title="name"
    aria-hidden="true"
  />
</template>

<style scoped>
.dot {
  display: inline-block;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgb(26 26 26 / 15%);
  vertical-align: middle;
}
</style>
