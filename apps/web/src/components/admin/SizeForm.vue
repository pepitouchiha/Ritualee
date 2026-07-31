<script setup lang="ts">
import type { SizeDto, SizeGroup, UpsertSizeInput } from '@ritualee/shared';
import { computed, ref, watch } from 'vue';

import BaseButton from '@/components/common/BaseButton.vue';
import BaseInput from '@/components/common/BaseInput.vue';
import { SIZE_GROUP_LABELS } from '@/composables/useSizeOptions';

const props = defineProps<{ size: SizeDto | null; busy?: boolean; error?: string | null }>();
const emit = defineEmits<{ submit: [payload: UpsertSizeInput]; cancel: [] }>();

const GROUPS: readonly SizeGroup[] = ['ropa', 'calzado', 'unica'];

const code = ref('');
const label = ref('');
const sizeGroup = ref<SizeGroup>('ropa');
const position = ref(0);

watch(
  () => props.size,
  (size) => {
    code.value = size?.code ?? '';
    label.value = size?.label ?? '';
    sizeGroup.value = size?.sizeGroup ?? 'ropa';
    position.value = size?.position ?? 0;
  },
  { immediate: true },
);

const codeError = computed(() => {
  const value = code.value.trim();
  if (value === '') return 'El código es obligatorio.';
  if (value.length > 10) return 'Máximo 10 caracteres.';
  return null;
});

const valid = computed(() => codeError.value === null && label.value.trim() !== '');

function submit(): void {
  if (!valid.value) return;
  emit('submit', {
    code: code.value.trim(),
    label: label.value.trim(),
    sizeGroup: sizeGroup.value,
    position: position.value,
  });
}
</script>

<template>
  <form class="size-form" @submit.prevent="submit">
    <BaseInput
      v-model="code"
      label="Código"
      hint="Lo que se ve en el selector: S, M, 37, U…"
      required
      :error="codeError"
      :disabled="busy"
      :maxlength="10"
    />

    <BaseInput
      v-model="label"
      label="Etiqueta"
      hint="Texto largo: «Talla M», «Única». Es lo que viaja en el mensaje de WhatsApp."
      required
      :disabled="busy"
    />

    <fieldset class="size-form__group" :disabled="busy">
      <legend class="rt-label">Grupo de tallaje <span aria-hidden="true">*</span></legend>
      <label v-for="group in GROUPS" :key="group" class="size-form__radio">
        <input v-model="sizeGroup" type="radio" :value="group" name="size-form-group" />
        <span>{{ SIZE_GROUP_LABELS[group] }}</span>
      </label>
      <p class="rt-hint">
        «Talla única» sirve para cualquier categoría; las otras dos solo para la suya.
      </p>
    </fieldset>

    <div class="rt-field">
      <label class="rt-label" for="size-position">Posición</label>
      <input
        id="size-position"
        v-model.number="position"
        class="rt-control"
        type="number"
        min="0"
        :disabled="busy"
      />
      <p class="rt-hint">Ordena el listado. Deja huecos para poder insertar tallas nuevas.</p>
    </div>

    <p v-if="error" class="size-form__error" role="alert">{{ error }}</p>

    <div class="size-form__actions">
      <BaseButton variant="ghost" :disabled="busy" @click="emit('cancel')">Cancelar</BaseButton>
      <BaseButton type="submit" :loading="busy" :disabled="!valid">
        {{ size === null ? 'Crear' : 'Guardar' }}
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.size-form {
  display: grid;
  gap: var(--rt-space-4);
}

.size-form__group {
  border: 0;
  padding: 0;
  margin: 0;
  display: grid;
  gap: var(--rt-space-2);
}

.size-form__radio {
  display: flex;
  align-items: center;
  gap: var(--rt-space-2);
  font-size: var(--rt-text-sm);
}

.size-form__error {
  color: var(--rt-color-danger);
  font-size: var(--rt-text-sm);
}

.size-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--rt-space-3);
}
</style>
