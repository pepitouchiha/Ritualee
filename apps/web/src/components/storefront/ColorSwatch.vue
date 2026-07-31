<script setup lang="ts">
import type { ColorDto } from '@ritualee/shared';
import { computed } from 'vue';

const props = withDefaults(defineProps<{ color: ColorDto; size?: 'sm' | 'md' | 'lg' }>(), {
  size: 'md',
});

/** Duotono para estampados: el manual lo pide para el swatch de la marca. */
const background = computed(() =>
  props.color.hexSecondary === null
    ? props.color.hex
    : `linear-gradient(135deg, ${props.color.hex} 0 50%, ${props.color.hexSecondary} 50% 100%)`,
);
</script>

<template>
  <span
    class="swatch"
    :class="`swatch--${size}`"
    :style="{ background }"
    :title="color.name"
    aria-hidden="true"
  />
</template>

<style scoped>
.swatch {
  display: inline-block;
  border-radius: 50%;
  /* Borde propio para que los colores muy claros (marfil) sigan viendose. */
  box-shadow: inset 0 0 0 1px rgb(26 26 26 / 12%);
}

.swatch--sm {
  width: 12px;
  height: 12px;
}

.swatch--md {
  width: 18px;
  height: 18px;
}

.swatch--lg {
  width: 28px;
  height: 28px;
}
</style>
