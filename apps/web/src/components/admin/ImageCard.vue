<script setup lang="ts">
import type { ColorDto, ProductImageDto } from '@ritualee/shared';
import { ref, watch } from 'vue';

const props = defineProps<{
  image: ProductImageDto;
  colors: ColorDto[];
  isPrimary: boolean;
  isFirst: boolean;
  isLast: boolean;
  busy?: boolean;
}>();

const emit = defineEmits<{
  save: [payload: { alt: string; colorId: string | null }];
  move: [direction: -1 | 1];
  'request-delete': [];
}>();

const alt = ref(props.image.alt);
const colorId = ref(props.image.colorId ?? '');

watch(
  () => props.image,
  (image) => {
    alt.value = image.alt;
    colorId.value = image.colorId ?? '';
  },
);

function save(): void {
  emit('save', { alt: alt.value, colorId: colorId.value === '' ? null : colorId.value });
}
</script>

<template>
  <article class="image-card">
    <div class="image-card__media">
      <img :src="image.thumbUrl" :alt="image.alt === '' ? 'Imagen del producto' : image.alt" />
      <span v-if="isPrimary" class="image-card__primary">Principal</span>
    </div>

    <div class="image-card__fields">
      <label class="rt-label" :for="`alt-${image.id}`">Texto alternativo</label>
      <input
        :id="`alt-${image.id}`"
        v-model="alt"
        class="rt-control image-card__control"
        type="text"
        :disabled="busy"
        @change="save"
      />
      <p class="rt-hint">Describe la foto: es clave para accesibilidad y SEO.</p>

      <label class="rt-label" :for="`color-${image.id}`">Color asociado</label>
      <select
        :id="`color-${image.id}`"
        v-model="colorId"
        class="rt-control image-card__control"
        :disabled="busy"
        @change="save"
      >
        <option value="">Sin color específico</option>
        <option v-for="color in colors" :key="color.id" :value="color.id">{{ color.name }}</option>
      </select>
    </div>

    <div class="image-card__actions">
      <!-- Alternativa accesible por teclado al arrastrar (obligatoria, FE-13). -->
      <button
        type="button"
        class="image-card__move"
        :disabled="isFirst || busy"
        @click="emit('move', -1)"
      >
        <span aria-hidden="true">↑</span>
        <span class="rt-visually-hidden">Mover antes</span>
      </button>
      <button
        type="button"
        class="image-card__move"
        :disabled="isLast || busy"
        @click="emit('move', 1)"
      >
        <span aria-hidden="true">↓</span>
        <span class="rt-visually-hidden">Mover después</span>
      </button>
      <button
        type="button"
        class="image-card__delete"
        :disabled="busy"
        @click="emit('request-delete')"
      >
        Eliminar
      </button>
    </div>
  </article>
</template>

<style scoped>
.image-card {
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: var(--rt-space-3);
  padding: var(--rt-space-3);
  border: 1px solid var(--rt-border-subtle);
  border-radius: var(--rt-radius-md);
  background: var(--rt-white);
}

.image-card__media {
  position: relative;
}

.image-card__media img {
  width: 110px;
  height: 138px;
  object-fit: cover;
  border-radius: var(--rt-radius-sm);
  background: var(--rt-surface-soft);
}

.image-card__primary {
  position: absolute;
  bottom: var(--rt-space-1);
  left: var(--rt-space-1);
  padding: 1px var(--rt-space-2);
  border-radius: var(--rt-radius-pill);
  background: var(--rt-rose-100);
  color: var(--rt-wine-600);
  font-size: var(--rt-text-xs);
}

.image-card__fields {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-1);
}

.image-card__control {
  padding: var(--rt-space-2);
}

.image-card__actions {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: var(--rt-space-2);
}

.image-card__move {
  width: 32px;
  height: 32px;
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-sm);
  background: transparent;
  color: var(--rt-color-primary);
}

.image-card__move:disabled {
  opacity: 0.4;
}

.image-card__delete {
  margin-left: auto;
  border: 0;
  background: transparent;
  color: var(--rt-color-danger);
  text-decoration: underline;
  font-size: var(--rt-text-sm);
}
</style>
