<script setup lang="ts">
defineProps<{ displayName: string; loggingOut?: boolean }>();
defineEmits<{ logout: [] }>();
</script>

<template>
  <header class="topbar">
    <p class="topbar__user">
      <span class="topbar__label">Sesión de</span>
      <strong>{{ displayName }}</strong>
    </p>

    <button type="button" class="topbar__logout" :disabled="loggingOut" @click="$emit('logout')">
      Cerrar sesión
    </button>
  </header>
</template>

<style scoped>
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--rt-space-4);
  padding: var(--rt-space-3) var(--rt-space-5);
  border-bottom: 1px solid var(--rt-border-subtle);
  background: var(--rt-white);
}

.topbar__user {
  font-size: var(--rt-text-sm);
}

.topbar__label {
  color: var(--rt-color-text-muted);
  margin-right: var(--rt-space-1);
}

.topbar__logout {
  padding: var(--rt-space-2) var(--rt-space-4);
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-sm);
  background: transparent;
  color: var(--rt-color-primary);
  font-size: var(--rt-text-sm);
}

.topbar__logout:hover:not(:disabled) {
  background: var(--rt-surface-soft);
}
</style>
