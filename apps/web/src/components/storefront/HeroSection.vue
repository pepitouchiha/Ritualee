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
      <p class="rt-eyebrow hero__settle" style="--rt-settle-delay: 0ms">Ritualeé</p>
      <h1 class="hero__title hero__settle" style="--rt-settle-delay: 90ms">
        El descanso también es un ritual
      </h1>
      <p class="hero__lead hero__settle" style="--rt-settle-delay: 180ms">
        Pijamas, batas, pantuflas y sets de descanso pensados para el cuidado de todos los días.
        Elige lo tuyo y cerramos el pedido por WhatsApp.
      </p>
      <BaseButton to="/catalogo" size="lg" class="hero__settle" style="--rt-settle-delay: 270ms">
        Ver el catálogo
      </BaseButton>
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

/*
 * Entrada orquestada, no decorativa: un solo gesto de "asentarse" (como
 * exhalar) que recorre eyebrow -> titulo -> lead -> cta con el delay que
 * cada elemento trae en `--rt-settle-delay`. `base.css` ya anula toda
 * animacion bajo `prefers-reduced-motion`, asi que no hace falta duplicar
 * esa guarda aqui.
 */
.hero__settle {
  animation: rt-hero-settle 700ms cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-delay: var(--rt-settle-delay, 0ms);
}

@keyframes rt-hero-settle {
  from {
    opacity: 0;
    transform: translateY(14px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
