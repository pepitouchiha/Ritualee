<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { RouterLink } from 'vue-router';

import { useToastStore } from '@/stores/toast';

const store = useToastStore();
const { toasts } = storeToRefs(store);
</script>

<template>
  <div class="toasts" role="region" aria-label="Notificaciones">
    <div
      v-for="toast in toasts"
      :key="toast.id"
      class="toast"
      :class="`toast--${toast.tone}`"
      :role="toast.tone === 'error' ? 'alert' : 'status'"
      aria-live="polite"
    >
      <p class="toast__message">{{ toast.message }}</p>

      <RouterLink
        v-if="toast.actionTo !== undefined && toast.actionLabel !== undefined"
        class="toast__action"
        :to="toast.actionTo"
        @click="store.dismiss(toast.id)"
      >
        {{ toast.actionLabel }}
      </RouterLink>

      <button type="button" class="toast__close" @click="store.dismiss(toast.id)">
        <span aria-hidden="true">×</span>
        <span class="rt-visually-hidden">Cerrar aviso</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  right: var(--rt-space-4);
  bottom: var(--rt-space-4);
  z-index: 60;
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-2);
  max-width: min(380px, calc(100vw - 2 * var(--rt-space-4)));
}

.toast {
  display: flex;
  align-items: center;
  gap: var(--rt-space-3);
  padding: var(--rt-space-3) var(--rt-space-4);
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-md);
  background: var(--rt-white);
  box-shadow: var(--rt-shadow-lg);
  font-size: var(--rt-text-sm);
}

.toast--success {
  border-left: 4px solid var(--rt-color-success);
}

.toast--error {
  border-left: 4px solid var(--rt-color-danger);
}

.toast--info {
  border-left: 4px solid var(--rt-color-primary);
}

.toast__message {
  flex: 1;
}

.toast__action {
  white-space: nowrap;
  font-weight: 500;
}

.toast__close {
  border: 0;
  background: transparent;
  color: var(--rt-color-text-muted);
  font-size: var(--rt-text-lg);
  line-height: 1;
  padding: var(--rt-space-1);
}

.toast__close:hover {
  color: var(--rt-color-primary);
}
</style>
