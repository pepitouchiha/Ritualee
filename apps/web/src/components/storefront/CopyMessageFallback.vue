<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps<{ message: string; phone: string }>();

const copied = ref(false);
const failed = ref(false);

/** `573001234567` -> `+57 300 123 4567` (solo presentacion). */
const readablePhone = computed(() => {
  const digits = props.phone.replace(/\D/g, '');
  if (digits.length < 8) return props.phone;
  const country = digits.slice(0, digits.length - 10) || digits.slice(0, 2);
  const rest = digits.slice(country.length);
  const groups = rest.replace(/(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');
  return `+${country} ${groups}`.trim();
});

async function copy(): Promise<void> {
  copied.value = false;
  failed.value = false;

  try {
    if (navigator.clipboard !== undefined) {
      await navigator.clipboard.writeText(props.message);
      copied.value = true;
      return;
    }
  } catch {
    // Sin permiso o contexto no seguro: se intenta el fallback clasico.
  }

  copied.value = copyWithTextarea(props.message);
  failed.value = !copied.value;
}

/** Fallback para navegadores sin Clipboard API o en contexto no seguro. */
function copyWithTextarea(text: string): boolean {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}
</script>

<template>
  <details class="fallback">
    <summary class="fallback__summary">¿No se abrió WhatsApp?</summary>

    <div class="fallback__body">
      <p class="fallback__hint">
        Copia el mensaje y envíalo al
        <strong>{{ readablePhone }}</strong>
        desde tu WhatsApp.
      </p>

      <pre class="fallback__preview">{{ message }}</pre>

      <button type="button" class="fallback__button" @click="copy">Copiar mensaje</button>

      <p v-if="copied" class="fallback__status" role="status">Mensaje copiado.</p>
      <p v-else-if="failed" class="fallback__status fallback__status--error" role="alert">
        No pudimos copiarlo automáticamente. Selecciona el texto de arriba y cópialo a mano.
      </p>
    </div>
  </details>
</template>

<style scoped>
.fallback {
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-md);
  padding: var(--rt-space-3) var(--rt-space-4);
  background: var(--rt-surface-muted);
}

.fallback__summary {
  cursor: pointer;
  font-size: var(--rt-text-sm);
  color: var(--rt-color-primary);
}

.fallback__body {
  margin-top: var(--rt-space-3);
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-3);
}

.fallback__hint {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}

.fallback__preview {
  max-height: 220px;
  overflow: auto;
  margin: 0;
  padding: var(--rt-space-3);
  border: 1px solid var(--rt-border-subtle);
  border-radius: var(--rt-radius-sm);
  background: var(--rt-white);
  font-family: ui-monospace, 'Cascadia Mono', Menlo, monospace;
  font-size: var(--rt-text-xs);
  white-space: pre-wrap;
  word-break: break-word;
}

.fallback__button {
  align-self: flex-start;
  padding: var(--rt-space-2) var(--rt-space-5);
  border: 1px solid var(--rt-color-primary);
  border-radius: var(--rt-radius-pill);
  background: transparent;
  color: var(--rt-color-primary);
  font-size: var(--rt-text-sm);
}

.fallback__button:hover {
  background: var(--rt-surface-soft);
}

.fallback__status {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}

.fallback__status--error {
  color: var(--rt-color-danger);
}
</style>
