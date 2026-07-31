<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    /** URL `wa.me` ya construida. `null` cuando el checkout no esta listo. */
    url: string | null;
    disabled?: boolean;
    /** Motivo mostrado bajo el boton cuando esta deshabilitado. */
    reason?: string | null;
    label?: string;
  }>(),
  { disabled: false, reason: null, label: 'Pedir por WhatsApp' },
);

const emit = defineEmits<{ checkout: [] }>();

/**
 * El `@click` NO hace `preventDefault`: solo registra que el usuario completo
 * el flujo. El navegador sigue el `href` con normalidad.
 */
function onClick(): void {
  emit('checkout');
}

const isDisabled = (): boolean => props.disabled || props.url === null;
</script>

<template>
  <div class="checkout">
    <!--
      Ancla real con `href` PRECOMPUTADO, jamas `window.open` tras un `await`:
      eso pierde el gesto del usuario y lo bloquean Safari iOS y Chrome (R5).
      Ademas es accesible por teclado y permite «abrir en pestaña nueva».
    -->
    <a
      v-if="!isDisabled() && url !== null"
      class="checkout__cta"
      :href="url"
      target="_blank"
      rel="noopener noreferrer"
      @click="onClick"
    >
      {{ label }}
    </a>

    <button v-else type="button" class="checkout__cta checkout__cta--disabled" disabled>
      {{ label }}
    </button>

    <p v-if="reason !== null" class="checkout__reason" role="status">{{ reason }}</p>
  </div>
</template>

<style scoped>
.checkout {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-2);
}

.checkout__cta {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: var(--rt-space-4) var(--rt-space-6);
  border: 1px solid transparent;
  border-radius: var(--rt-radius-pill);
  background: var(--rt-color-primary);
  color: var(--rt-color-text-on-primary);
  font-family: var(--rt-font-body);
  font-size: var(--rt-text-lg);
  letter-spacing: var(--rt-tracking-wide);
  text-align: center;
  text-decoration: none;
  transition: background-color var(--rt-transition);
}

.checkout__cta:hover:not(:disabled) {
  /* Oscurece; nunca aclarar a rose-400 (perderia contraste). */
  background: var(--rt-color-primary-hover);
  color: var(--rt-color-text-on-primary);
}

.checkout__cta--disabled {
  opacity: 0.55;
}

.checkout__reason {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
  text-align: center;
}
</style>
