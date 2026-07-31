<script setup lang="ts">
import type { ColorDto, ProductImageDto } from '@ritualee/shared';
import { ref } from 'vue';

import ConfirmDialog from './ConfirmDialog.vue';
import ImageCard from './ImageCard.vue';
import { deleteImage, reorderImages, updateImage } from '@/services/admin.service';
import { ApiClientError } from '@/services/http';

const props = defineProps<{
  productId: string;
  images: ProductImageDto[];
  colors: ColorDto[];
}>();

const emit = defineEmits<{ changed: [] }>();

const busy = ref(false);
const errorMessage = ref<string | null>(null);

function fail(cause: unknown, fallback: string): void {
  errorMessage.value = cause instanceof ApiClientError ? cause.message : fallback;
}

async function save(
  imageId: string,
  payload: { alt: string; colorId: string | null },
): Promise<void> {
  errorMessage.value = null;
  busy.value = true;
  try {
    await updateImage(imageId, payload);
    emit('changed');
  } catch (cause) {
    fail(cause, 'No pudimos guardar los datos de la imagen.');
  } finally {
    busy.value = false;
  }
}

/** Reordena con los botones y persiste el orden COMPLETO, como pide la API. */
async function move(index: number, direction: -1 | 1): Promise<void> {
  const target = index + direction;
  const ordered = [...props.images];
  const current = ordered[index];
  const swap = ordered[target];
  if (current === undefined || swap === undefined) return;

  ordered[index] = swap;
  ordered[target] = current;

  errorMessage.value = null;
  busy.value = true;
  try {
    await reorderImages(props.productId, { imageIds: ordered.map((image) => image.id) });
    emit('changed');
  } catch (cause) {
    fail(cause, 'No pudimos reordenar las imágenes.');
  } finally {
    busy.value = false;
  }
}

const pendingDelete = ref<ProductImageDto | null>(null);

async function confirmDelete(): Promise<void> {
  const target = pendingDelete.value;
  if (target === null) return;

  errorMessage.value = null;
  busy.value = true;
  try {
    await deleteImage(target.id);
    pendingDelete.value = null;
    emit('changed');
  } catch (cause) {
    fail(cause, 'No pudimos eliminar la imagen.');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="grid-wrap">
    <p v-if="images.length === 0" class="grid-wrap__empty">
      Todavía no hay imágenes. La primera que subas será la principal del catálogo.
    </p>

    <ul v-else class="grid">
      <li v-for="(image, index) in images" :key="image.id">
        <ImageCard
          :image="image"
          :colors="colors"
          :is-primary="index === 0"
          :is-first="index === 0"
          :is-last="index === images.length - 1"
          :busy="busy"
          @save="save(image.id, $event)"
          @move="move(index, $event)"
          @request-delete="pendingDelete = image"
        />
      </li>
    </ul>

    <p v-if="errorMessage !== null" class="grid-wrap__error" role="alert">{{ errorMessage }}</p>

    <ConfirmDialog
      :open="pendingDelete !== null"
      title="¿Eliminar esta imagen?"
      message="Se borra el archivo del servidor. Si era la principal, pasará a serlo la siguiente."
      confirm-label="Eliminar"
      :busy="busy"
      @cancel="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  gap: var(--rt-space-3);
}

.grid-wrap__empty {
  padding: var(--rt-space-4);
  color: var(--rt-color-text-muted);
  font-size: var(--rt-text-sm);
}

.grid-wrap__error {
  margin-top: var(--rt-space-3);
  color: var(--rt-color-danger);
  font-size: var(--rt-text-sm);
}

@media (min-width: 700px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
