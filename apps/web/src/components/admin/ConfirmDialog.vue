<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';

import BaseButton from '@/components/common/BaseButton.vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: 'default' | 'danger';
    busy?: boolean;
  }>(),
  {
    message: undefined,
    confirmLabel: 'Confirmar',
    cancelLabel: 'Cancelar',
    tone: 'danger',
    busy: false,
  },
);

const emit = defineEmits<{ confirm: []; cancel: [] }>();

const dialog = ref<HTMLElement | null>(null);
const confirmButton = ref<InstanceType<typeof BaseButton> | null>(null);

/** Foco atrapado dentro del dialogo mientras esta abierto. */
function focusables(): HTMLElement[] {
  if (dialog.value === null) return [];
  return Array.from(
    dialog.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    ),
  );
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.stopPropagation();
    emit('cancel');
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
    <div
      ref="dialog"
      class="dialog"
      role="alertdialog"
      aria-modal="true"
      :aria-label="title"
      :aria-busy="busy ? 'true' : undefined"
    >
      <h2 class="dialog__title">{{ title }}</h2>
      <p v-if="message !== undefined" class="dialog__message">{{ message }}</p>
      <slot />

      <div class="dialog__actions">
        <BaseButton variant="ghost" :disabled="busy" @click="emit('cancel')">
          {{ cancelLabel }}
        </BaseButton>
        <BaseButton
          ref="confirmButton"
          :variant="tone === 'danger' ? 'danger' : 'primary'"
          :loading="busy"
          @click="emit('confirm')"
        >
          {{ confirmLabel }}
        </BaseButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--rt-space-4);
  background: rgb(26 26 26 / 45%);
}

.dialog {
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  overflow: auto;
  padding: var(--rt-space-6);
  border-radius: var(--rt-radius-md);
  background: var(--rt-white);
  box-shadow: var(--rt-shadow-lg);
}

.dialog__title {
  font-size: var(--rt-text-xl);
  margin-bottom: var(--rt-space-3);
}

.dialog__message {
  color: var(--rt-color-text-muted);
  margin-bottom: var(--rt-space-4);
}

.dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--rt-space-3);
  margin-top: var(--rt-space-5);
}
</style>
