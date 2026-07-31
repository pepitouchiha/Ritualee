<script setup lang="ts">
import type { ColorDto, UpsertColorInput } from '@ritualee/shared';
import { computed, ref, watch } from 'vue';

import ColorDot from './ColorDot.vue';
import BaseButton from '@/components/common/BaseButton.vue';
import BaseInput from '@/components/common/BaseInput.vue';

const props = defineProps<{ color: ColorDto | null; busy?: boolean; error?: string | null }>();
const emit = defineEmits<{ submit: [payload: UpsertColorInput]; cancel: [] }>();

/** Misma regex que el `CHECK` de la base de datos. */
const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

const name = ref('');
const slug = ref('');
const hex = ref('#dfb1be');
const hexSecondary = ref('');

watch(
  () => props.color,
  (color) => {
    name.value = color?.name ?? '';
    slug.value = color?.slug ?? '';
    hex.value = color?.hex ?? '#dfb1be';
    hexSecondary.value = color?.hexSecondary ?? '';
  },
  { immediate: true },
);

const hexError = computed(() =>
  HEX_PATTERN.test(hex.value) ? null : 'Usa el formato #rrggbb (por ejemplo #dfb1be).',
);

const hexSecondaryError = computed(() =>
  hexSecondary.value === '' || HEX_PATTERN.test(hexSecondary.value)
    ? null
    : 'Usa el formato #rrggbb o déjalo vacío.',
);

const valid = computed(
  () => name.value.trim() !== '' && hexError.value === null && hexSecondaryError.value === null,
);

function submit(): void {
  if (!valid.value) return;
  emit('submit', {
    name: name.value.trim(),
    ...(slug.value.trim() === '' ? {} : { slug: slug.value.trim() }),
    hex: hex.value.toLowerCase(),
    hexSecondary: hexSecondary.value === '' ? null : hexSecondary.value.toLowerCase(),
  });
}
</script>

<template>
  <form class="color-form" @submit.prevent="submit">
    <BaseInput v-model="name" label="Nombre" required :disabled="busy" />
    <BaseInput v-model="slug" label="Slug (opcional)" :disabled="busy" />

    <div class="color-form__row">
      <div class="rt-field color-form__picker">
        <label class="rt-label" for="color-hex">Color</label>
        <input
          id="color-hex"
          v-model="hex"
          type="color"
          class="color-form__native"
          :disabled="busy"
        />
      </div>

      <BaseInput
        v-model="hex"
        label="Hex"
        :error="hexError"
        :disabled="busy"
        :maxlength="7"
        hint="#rrggbb"
      />
    </div>

    <BaseInput
      v-model="hexSecondary"
      label="Hex secundario (opcional)"
      hint="Para estampados o duotono en el swatch."
      :error="hexSecondaryError"
      :disabled="busy"
      :maxlength="7"
    />

    <p class="color-form__preview">
      <ColorDot
        :hex="hexError === null ? hex : '#ffffff'"
        :hex-secondary="hexSecondaryError === null && hexSecondary !== '' ? hexSecondary : null"
        :size="32"
      />
      <span>Vista previa del swatch</span>
    </p>

    <p v-if="error" class="color-form__error" role="alert">{{ error }}</p>

    <div class="color-form__actions">
      <BaseButton variant="ghost" :disabled="busy" @click="emit('cancel')">Cancelar</BaseButton>
      <BaseButton type="submit" :loading="busy" :disabled="!valid">
        {{ color === null ? 'Crear' : 'Guardar' }}
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.color-form {
  display: grid;
  gap: var(--rt-space-4);
}

.color-form__row {
  display: flex;
  align-items: flex-start;
  gap: var(--rt-space-3);
}

.color-form__picker {
  flex: 0 0 auto;
}

.color-form__native {
  width: 56px;
  height: 44px;
  padding: 0;
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-sm);
  background: var(--rt-white);
}

.color-form__preview {
  display: flex;
  align-items: center;
  gap: var(--rt-space-3);
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}

.color-form__error {
  color: var(--rt-color-danger);
  font-size: var(--rt-text-sm);
}

.color-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--rt-space-3);
}
</style>
