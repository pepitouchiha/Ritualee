<script setup lang="ts">
import pattern from '@/assets/brand/pattern.svg';
import BaseButton from '@/components/common/BaseButton.vue';
import AppContainer from '@/components/layout/AppContainer.vue';
</script>

<template>
  <section class="hero">
    <!--
      El patron del isotipo va como textura de baja opacidad y NUNCA detras del
      parrafo: el texto vive en su propia capa, sobre fondo plano.
    -->
    <div class="hero__pattern" :style="{ backgroundImage: `url(${pattern})` }" aria-hidden="true" />

    <AppContainer narrow class="hero__inner">
      <p class="rt-eyebrow">Ritualeé</p>
      <h1 class="hero__title">El descanso también es un ritual</h1>
      <p class="hero__lead">
        Pijamas, batas, pantuflas y sets de descanso pensados para el cuidado de todos los días.
        Elige lo tuyo y cerramos el pedido por WhatsApp.
      </p>
      <BaseButton to="/catalogo" size="lg">Ver el catálogo</BaseButton>
    </AppContainer>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  background: var(--rt-white);
  padding-block: var(--rt-space-10);
}

.hero__pattern {
  position: absolute;
  inset: 0;
  background-repeat: repeat;
  background-size: 240px 240px;
  opacity: 0.35;
  pointer-events: none;
}

.hero__inner {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--rt-space-5);
}

.hero__title {
  max-width: 14ch;
}

.hero__lead {
  max-width: 52ch;
  font-size: var(--rt-text-lg);
  color: var(--rt-color-text);
  /* Capa propia: el patron no pasa por debajo del parrafo. */
  background: var(--rt-white);
  padding: var(--rt-space-2) 0;
}
</style>
