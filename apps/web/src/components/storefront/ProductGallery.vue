<script setup lang="ts">
import type { ProductImageDto } from '@ritualee/shared';
import { computed, ref, watch } from 'vue';

import isotype from '@/assets/brand/isotype.svg';

const props = withDefaults(
  defineProps<{
    images: ProductImageDto[];
    productName: string;
    /** Color elegido: si hay imagenes suyas, la galeria se filtra a ellas. */
    colorId?: string | null;
  }>(),
  { colorId: null },
);

const activeIndex = ref(0);

/** Si el color elegido no tiene imagenes propias, se muestran todas. */
const visibleImages = computed(() => {
  if (props.colorId === null) return props.images;
  const filtered = props.images.filter((image) => image.colorId === props.colorId);
  return filtered.length > 0 ? filtered : props.images;
});

const activeImage = computed(() => visibleImages.value[activeIndex.value] ?? null);

watch(visibleImages, () => {
  activeIndex.value = 0;
});
</script>

<template>
  <div class="gallery">
    <figure class="gallery__main">
      <img
        v-if="activeImage !== null"
        :src="activeImage.url"
        :alt="activeImage.alt === '' ? productName : activeImage.alt"
        :width="activeImage.width"
        :height="activeImage.height"
        class="gallery__image"
      />
      <div
        v-else
        class="gallery__image gallery__image--placeholder rt-media-placeholder"
        :style="{ '--rt-icon': `url(${isotype})` }"
        aria-hidden="true"
      />
    </figure>

    <ul v-if="visibleImages.length > 1" class="gallery__thumbs">
      <li v-for="(image, index) in visibleImages" :key="image.id">
        <button
          type="button"
          class="gallery__thumb"
          :aria-pressed="index === activeIndex"
          @click="activeIndex = index"
        >
          <img :src="image.thumbUrl" :alt="`Ver imagen ${index + 1} de ${productName}`" />
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.gallery {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-3);
}

.gallery__main {
  margin: 0;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  border-radius: var(--rt-radius-md);
  background: var(--rt-surface-muted);
}

.gallery__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.gallery__image--placeholder {
  background: var(--rt-surface-soft);
}

.gallery__thumbs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rt-space-2);
}

.gallery__thumb {
  width: 72px;
  height: 90px;
  padding: 0;
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-sm);
  overflow: hidden;
  background: var(--rt-surface-muted);
}

.gallery__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.gallery__thumb[aria-pressed='true'] {
  border-color: var(--rt-color-primary);
  box-shadow: inset 0 0 0 1px var(--rt-color-primary);
}
</style>
