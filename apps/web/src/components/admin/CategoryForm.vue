<script setup lang="ts">
import type { CategoryDto, CategorySizeGroup, UpsertCategoryInput } from '@ritualee/shared';
import { ref, watch } from 'vue';

import BaseButton from '@/components/common/BaseButton.vue';
import BaseInput from '@/components/common/BaseInput.vue';
import { CATEGORY_SIZE_GROUP_OPTIONS } from '@/composables/useSizeOptions';

const props = defineProps<{
  /** `null` = alta; con valor = edicion. */
  category: CategoryDto | null;
  busy?: boolean;
  error?: string | null;
}>();

const emit = defineEmits<{ submit: [payload: UpsertCategoryInput]; cancel: [] }>();

const name = ref('');
const slug = ref('');
const description = ref('');
const sizeGroup = ref<CategorySizeGroup>('ropa');
const isActive = ref(true);

watch(
  () => props.category,
  (category) => {
    name.value = category?.name ?? '';
    slug.value = category?.slug ?? '';
    description.value = category?.description ?? '';
    sizeGroup.value = category?.sizeGroup ?? 'ropa';
    isActive.value = category?.isActive ?? true;
  },
  { immediate: true },
);

function submit(): void {
  emit('submit', {
    name: name.value.trim(),
    ...(slug.value.trim() === '' ? {} : { slug: slug.value.trim() }),
    description: description.value.trim() === '' ? null : description.value.trim(),
    sizeGroup: sizeGroup.value,
    isActive: isActive.value,
  });
}
</script>

<template>
  <form class="category-form" @submit.prevent="submit">
    <BaseInput v-model="name" label="Nombre" required :disabled="busy" />
    <BaseInput
      v-model="slug"
      label="Slug (opcional)"
      hint="Si lo dejas vacío se genera desde el nombre."
      :disabled="busy"
    />
    <BaseInput v-model="description" label="Descripción" multiline :rows="2" :disabled="busy" />

    <fieldset class="category-form__group" :disabled="busy">
      <legend class="rt-label">Tipo de tallaje <span aria-hidden="true">*</span></legend>

      <label
        v-for="option in CATEGORY_SIZE_GROUP_OPTIONS"
        :key="option.value"
        class="category-form__radio"
      >
        <input v-model="sizeGroup" type="radio" :value="option.value" name="size-group" />
        <span>{{ option.label }}</span>
      </label>

      <p class="rt-hint">
        La talla Única está siempre disponible, sin importar el tipo de tallaje.
      </p>
    </fieldset>

    <label class="category-form__check">
      <input v-model="isActive" type="checkbox" :disabled="busy" />
      <span>Activa (visible en el catálogo público)</span>
    </label>

    <p v-if="error" class="category-form__error" role="alert">{{ error }}</p>

    <div class="category-form__actions">
      <BaseButton variant="ghost" :disabled="busy" @click="emit('cancel')">Cancelar</BaseButton>
      <BaseButton type="submit" :loading="busy">
        {{ category === null ? 'Crear' : 'Guardar' }}
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.category-form {
  display: grid;
  gap: var(--rt-space-4);
}

.category-form__group {
  border: 0;
  padding: 0;
  margin: 0;
  display: grid;
  gap: var(--rt-space-2);
}

.category-form__radio {
  display: flex;
  align-items: center;
  gap: var(--rt-space-2);
  font-size: var(--rt-text-sm);
}

.category-form__check {
  display: flex;
  align-items: center;
  gap: var(--rt-space-2);
  font-size: var(--rt-text-sm);
}

.category-form__error {
  color: var(--rt-color-danger);
  font-size: var(--rt-text-sm);
}

.category-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--rt-space-3);
}
</style>
