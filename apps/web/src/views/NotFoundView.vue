<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue';
import AppContainer from '@/components/layout/AppContainer.vue';
</script>

<template>
  <AppContainer narrow class="not-found">
    <p class="rt-eyebrow">Error 404</p>
    <h1>Esta página se fue a dormir</h1>
    <p class="not-found__text">
      El enlace que seguiste no existe o cambió de sitio. Puedes volver al inicio o mirar el
      catálogo completo.
    </p>

    <div class="not-found__actions">
      <BaseButton to="/">Ir al inicio</BaseButton>
      <BaseButton to="/catalogo" variant="secondary">Ver catálogo</BaseButton>
    </div>
  </AppContainer>
</template>

<style scoped>
.not-found {
  padding-block: var(--rt-space-10);
  text-align: center;
}

.not-found__text {
  max-width: 48ch;
  margin: var(--rt-space-4) auto 0;
  color: var(--rt-color-text-muted);
}

.not-found__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--rt-space-3);
  margin-top: var(--rt-space-6);
}
</style>
