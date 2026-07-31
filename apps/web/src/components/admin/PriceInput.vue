<script setup lang="ts">
import { computed, useId, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    /** Entero de pesos colombianos, sin decimales (D4). */
    modelValue: number;
    label?: string;
    error?: string | null;
    disabled?: boolean;
    required?: boolean;
  }>(),
  { label: 'Precio (COP)', error: null, disabled: false, required: true },
);

const emit = defineEmits<{ 'update:modelValue': [value: number] }>();

const id = useId();
const hintId = computed(() => `${id}-hint`);
const errorId = computed(() => (props.error ? `${id}-error` : undefined));

/** Agrupacion de miles con punto, igual que `formatCop` pero sin el `$`. */
function group(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

const display = ref(group(props.modelValue));

watch(
  () => props.modelValue,
  (value) => {
    if (parseDigits(display.value) !== value) display.value = group(value);
  },
);

/** Se descarta todo lo que no sea digito: ni decimales ni signo negativo. */
function parseDigits(raw: string): number {
  const digits = raw.replace(/\D/g, '');
  if (digits === '') return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Posicion del caret tras reformatear, contada en DIGITOS y no en caracteres:
 * al insertar o quitar puntos de millar los indices absolutos se desplazan.
 */
function caretAfterDigits(formatted: string, digitCount: number): number {
  let position = 0;
  let seen = 0;
  while (position < formatted.length && seen < digitCount) {
    if (/\d/.test(formatted.charAt(position))) seen += 1;
    position += 1;
  }
  return position;
}

function onInput(event: Event): void {
  const target = event.target as HTMLInputElement;

  // Cuantos digitos habia a la izquierda del caret ANTES de reformatear.
  const caret = target.selectionStart ?? target.value.length;
  const digitsBeforeCaret = target.value.slice(0, caret).replace(/\D/g, '').length;

  const digits = target.value.replace(/\D/g, '');

  // Vaciar el campo debe ser posible: se muestra vacio y se emite 0, en vez de
  // repintar un «0» que el usuario no puede borrar.
  const formatted = digits === '' ? '' : group(parseDigits(digits));

  display.value = formatted;
  target.value = formatted;
  target.setSelectionRange(
    caretAfterDigits(formatted, digitsBeforeCaret),
    caretAfterDigits(formatted, digitsBeforeCaret),
  );

  emit('update:modelValue', parseDigits(digits));
}
</script>

<template>
  <div class="rt-field">
    <label class="rt-label" :for="id">
      {{ label }}
      <span v-if="required" aria-hidden="true">*</span>
    </label>

    <div class="price">
      <span class="price__prefix" aria-hidden="true">$</span>
      <input
        :id="id"
        class="rt-control price__input"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        :value="display"
        :disabled="disabled"
        :required="required"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="[hintId, errorId].filter(Boolean).join(' ') || undefined"
        @input="onInput"
      />
    </div>

    <p :id="hintId" class="rt-hint">Pesos colombianos, sin decimales ni centavos.</p>
    <p v-if="error" :id="errorId" class="rt-error-text">{{ error }}</p>
  </div>
</template>

<style scoped>
.price {
  position: relative;
  display: flex;
  align-items: center;
}

.price__prefix {
  position: absolute;
  left: var(--rt-space-4);
  color: var(--rt-color-text-muted);
  pointer-events: none;
}

.price__input {
  padding-left: var(--rt-space-7);
  font-variant-numeric: tabular-nums;
}
</style>
