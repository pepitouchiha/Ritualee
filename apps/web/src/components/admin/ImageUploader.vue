<script setup lang="ts">
import { ref } from 'vue';

import BaseButton from '@/components/common/BaseButton.vue';
import { uploadImages } from '@/services/admin.service';
import { ApiClientError } from '@/services/http';

const props = defineProps<{ productId: string; disabled?: boolean }>();
const emit = defineEmits<{ uploaded: [] }>();

/** El servidor revalida; esto es solo para dar un mensaje claro antes de subir. */
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILES = 8;
const MAX_BYTES = 8 * 1024 * 1024;

const input = ref<HTMLInputElement | null>(null);
const dragging = ref(false);
const uploading = ref(false);
const progress = ref(0);
const errors = ref<string[]>([]);
/** Vista previa optimista mientras el servidor procesa los derivados WebP. */
const previews = ref<string[]>([]);

function validate(files: File[]): { valid: File[]; problems: string[] } {
  const problems: string[] = [];
  const valid: File[] = [];

  for (const file of files) {
    if (!ACCEPTED.includes(file.type)) {
      problems.push(`«${file.name}»: solo aceptamos JPG, PNG o WebP.`);
      continue;
    }
    if (file.size > MAX_BYTES) {
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      problems.push(`«${file.name}» pesa ${mb} MB; el máximo son 8 MB.`);
      continue;
    }
    valid.push(file);
  }

  if (valid.length > MAX_FILES) {
    problems.push(`Solo se pueden subir ${MAX_FILES} imágenes a la vez.`);
    return { valid: valid.slice(0, MAX_FILES), problems };
  }

  return { valid, problems };
}

function clearPreviews(): void {
  for (const url of previews.value) URL.revokeObjectURL(url);
  previews.value = [];
}

async function upload(files: File[]): Promise<void> {
  errors.value = [];
  const { valid, problems } = validate(files);
  errors.value = problems;

  if (valid.length === 0) return;

  clearPreviews();
  previews.value = valid.map((file) => URL.createObjectURL(file));
  uploading.value = true;
  progress.value = 15;

  // `fetch` no expone progreso de subida; se muestra un avance indicativo.
  const ticker = setInterval(() => {
    progress.value = Math.min(90, progress.value + 10);
  }, 400);

  try {
    await uploadImages(props.productId, valid);
    progress.value = 100;
    emit('uploaded');
  } catch (cause) {
    errors.value = [
      cause instanceof ApiClientError ? cause.message : 'No pudimos subir las imágenes.',
    ];
  } finally {
    clearInterval(ticker);
    uploading.value = false;
    clearPreviews();
    if (input.value !== null) input.value.value = '';
  }
}

function onSelect(event: Event): void {
  const files = Array.from((event.target as HTMLInputElement).files ?? []);
  if (files.length > 0) void upload(files);
}

function onDrop(event: DragEvent): void {
  dragging.value = false;
  if (props.disabled === true) return;
  const files = Array.from(event.dataTransfer?.files ?? []);
  if (files.length > 0) void upload(files);
}
</script>

<template>
  <div
    class="uploader"
    :class="{ 'uploader--dragging': dragging }"
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop.prevent="onDrop"
  >
    <p class="uploader__text">Arrastra imágenes aquí o selecciónalas.</p>
    <p class="uploader__hint">JPG, PNG o WebP · máximo 8 MB por archivo · hasta 8 a la vez.</p>

    <label class="rt-visually-hidden" for="subir-imagenes">Seleccionar imágenes</label>
    <input
      id="subir-imagenes"
      ref="input"
      class="uploader__input"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      :disabled="disabled || uploading"
      @change="onSelect"
    />

    <BaseButton
      size="sm"
      variant="secondary"
      :disabled="disabled || uploading"
      @click="input?.click()"
    >
      Elegir archivos
    </BaseButton>

    <div v-if="uploading" class="uploader__progress">
      <div
        class="uploader__bar"
        role="progressbar"
        aria-label="Subiendo imágenes"
        :aria-valuenow="progress"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <span class="uploader__fill" :style="{ width: `${progress}%` }" />
      </div>

      <ul v-if="previews.length > 0" class="uploader__previews">
        <li v-for="(url, index) in previews" :key="url">
          <img :src="url" :alt="`Vista previa ${index + 1}`" width="56" height="70" />
        </li>
      </ul>
    </div>

    <ul v-if="errors.length > 0" class="uploader__errors" role="alert">
      <li v-for="message in errors" :key="message">{{ message }}</li>
    </ul>
  </div>
</template>

<style scoped>
.uploader {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--rt-space-2);
  padding: var(--rt-space-5);
  border: 1px dashed var(--rt-border);
  border-radius: var(--rt-radius-md);
  background: var(--rt-white);
}

.uploader--dragging {
  border-color: var(--rt-color-primary);
  background: var(--rt-surface-soft);
}

.uploader__text {
  font-size: var(--rt-text-sm);
}

.uploader__hint {
  font-size: var(--rt-text-xs);
  color: var(--rt-color-text-muted);
}

.uploader__input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

.uploader__progress {
  width: 100%;
  margin-top: var(--rt-space-3);
}

.uploader__bar {
  height: 6px;
  border-radius: var(--rt-radius-pill);
  background: var(--rt-border-subtle);
  overflow: hidden;
}

.uploader__fill {
  display: block;
  height: 100%;
  background: var(--rt-color-primary);
  transition: width var(--rt-transition);
}

.uploader__previews {
  display: flex;
  gap: var(--rt-space-2);
  margin-top: var(--rt-space-3);
}

.uploader__previews img {
  width: 56px;
  height: 70px;
  object-fit: cover;
  border-radius: var(--rt-radius-sm);
  opacity: 0.65;
}

.uploader__errors {
  margin-top: var(--rt-space-2);
  font-size: var(--rt-text-sm);
  color: var(--rt-color-danger);
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-1);
}
</style>
