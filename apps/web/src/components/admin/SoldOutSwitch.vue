<script setup lang="ts">
import { ref, useId, watch } from 'vue';

import { ApiClientError } from '@/services/http';

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    /** Distingue el microcopy del producto del de la variante (D1). */
    scope: 'product' | 'variant';
    label?: string;
    disabled?: boolean;
    /** Persiste el cambio. Si rechaza, el switch revierte solo. */
    save: (isSoldOut: boolean) => Promise<unknown>;
    showHint?: boolean;
  }>(),
  { label: 'Agotado', disabled: false, showHint: true },
);

const emit = defineEmits<{ 'update:modelValue': [value: boolean]; error: [message: string] }>();

const id = useId();
const checked = ref(props.modelValue);
const saving = ref(false);

watch(
  () => props.modelValue,
  (value) => {
    checked.value = value;
  },
);

const HINTS: Record<'product' | 'variant', string> = {
  product: 'Oculta la disponibilidad de todo el producto.',
  variant: 'Solo esta talla y color.',
};

/** Optimista: se pinta el cambio y se revierte si el servidor lo rechaza. */
async function toggle(): Promise<void> {
  if (props.disabled || saving.value) return;

  const previous = checked.value;
  const next = !previous;

  checked.value = next;
  emit('update:modelValue', next);
  saving.value = true;

  try {
    await props.save(next);
  } catch (cause) {
    checked.value = previous;
    emit('update:modelValue', previous);
    emit(
      'error',
      cause instanceof ApiClientError ? cause.message : 'No pudimos guardar el cambio.',
    );
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="switch-field">
    <button
      :id="id"
      type="button"
      role="switch"
      class="switch"
      :aria-checked="checked"
      :aria-describedby="showHint ? `${id}-hint` : undefined"
      :disabled="disabled || saving"
      @click="toggle"
    >
      <span class="switch__track"><span class="switch__thumb" /></span>
      <span class="switch__label">{{ label }}</span>
    </button>

    <p v-if="showHint" :id="`${id}-hint`" class="switch__hint">{{ HINTS[scope] }}</p>
  </div>
</template>

<style scoped>
.switch {
  display: inline-flex;
  align-items: center;
  gap: var(--rt-space-2);
  border: 0;
  background: transparent;
  padding: 0;
  color: inherit;
  font-size: var(--rt-text-sm);
}

.switch__track {
  position: relative;
  display: inline-block;
  width: 40px;
  height: 22px;
  border-radius: var(--rt-radius-pill);
  background: var(--rt-border);
  transition: background-color var(--rt-transition);
}

.switch__thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--rt-white);
  transition: transform var(--rt-transition);
}

.switch[aria-checked='true'] .switch__track {
  background: var(--rt-color-primary);
}

.switch[aria-checked='true'] .switch__thumb {
  transform: translateX(18px);
}

.switch:disabled {
  opacity: 0.6;
}

.switch__hint {
  margin-top: var(--rt-space-1);
  font-size: var(--rt-text-xs);
  color: var(--rt-color-text-muted);
}
</style>
