<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';

/** Envoltorio de dialogo para los formularios del panel (FE-14). */
const props = defineProps<{ open: boolean; title: string }>();
const emit = defineEmits<{ close: [] }>();

const dialog = ref<HTMLElement | null>(null);

function focusables(): HTMLElement[] {
  if (dialog.value === null) return [];
  return Array.from(
    dialog.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    emit('close');
    return;
  }
  if (event.key !== 'Tab') return;

  const items = focusables();
  const first = items[0];
  const last = items[items.length - 1];
  if (first === undefined || last === undefined) return;

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

watch(
  () => props.open,
  async (open) => {
    if (!open) return;
    await nextTick();
    focusables()[0]?.focus();
  },
);
</script>

<template>
  <div v-if="open" class="overlay" @keydown="onKeydown">
    <div ref="dialog" class="modal" role="dialog" aria-modal="true" :aria-label="title">
      <header class="modal__header">
        <h2 class="modal__title">{{ title }}</h2>
        <button type="button" class="modal__close" @click="emit('close')">
          <span aria-hidden="true">×</span>
          <span class="rt-visually-hidden">Cerrar</span>
        </button>
      </header>

      <slot />
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 65;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--rt-space-4);
  background: rgb(26 26 26 / 45%);
}

.modal {
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  overflow: auto;
  padding: var(--rt-space-5);
  border-radius: var(--rt-radius-md);
  background: var(--rt-white);
  box-shadow: var(--rt-shadow-lg);
}

.modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--rt-space-3);
  margin-bottom: var(--rt-space-4);
}

.modal__title {
  font-size: var(--rt-text-xl);
}

.modal__close {
  border: 0;
  background: transparent;
  color: var(--rt-color-text-muted);
  font-size: var(--rt-text-2xl);
  line-height: 1;
  padding: var(--rt-space-1);
}

.modal__close:hover {
  color: var(--rt-color-primary);
}
</style>
