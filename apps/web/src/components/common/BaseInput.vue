<script setup lang="ts">
import { computed, useId } from 'vue';

const props = withDefaults(
  defineProps<{
    label: string;
    modelValue: string;
    type?: 'text' | 'email' | 'password' | 'search' | 'url' | 'number';
    placeholder?: string;
    hint?: string;
    /** Mensaje de error; si viene, marca el campo como invalido. */
    error?: string | null;
    required?: boolean;
    disabled?: boolean;
    autocomplete?: string;
    maxlength?: number;
    /** Renderiza un `<textarea>` en vez de un `<input>`. */
    multiline?: boolean;
    rows?: number;
  }>(),
  {
    type: 'text',
    placeholder: undefined,
    hint: undefined,
    error: null,
    required: false,
    disabled: false,
    autocomplete: undefined,
    maxlength: undefined,
    multiline: false,
    rows: 4,
  },
);

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const id = useId();
const hintId = computed(() => (props.hint === undefined ? undefined : `${id}-hint`));
const errorId = computed(() => (props.error ? `${id}-error` : undefined));
const describedBy = computed(() => {
  const ids = [hintId.value, errorId.value].filter((value): value is string => value !== undefined);
  return ids.length > 0 ? ids.join(' ') : undefined;
});

function onInput(event: Event): void {
  const target = event.target as HTMLInputElement | HTMLTextAreaElement;
  emit('update:modelValue', target.value);
}
</script>

<template>
  <div class="rt-field">
    <label class="rt-label" :for="id">
      {{ label }}
      <span v-if="required" aria-hidden="true">*</span>
    </label>

    <textarea
      v-if="multiline"
      :id="id"
      class="rt-control"
      :value="modelValue"
      :rows="rows"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      :maxlength="maxlength"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      @input="onInput"
    />
    <input
      v-else
      :id="id"
      class="rt-control"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      :maxlength="maxlength"
      :autocomplete="autocomplete"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      @input="onInput"
    />

    <p v-if="hint !== undefined" :id="hintId" class="rt-hint">{{ hint }}</p>
    <p v-if="error" :id="errorId" class="rt-error-text">{{ error }}</p>
  </div>
</template>
