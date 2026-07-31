<script setup lang="ts">
import { formatCop } from '@ritualee/shared';

defineProps<{ totalCop: number; itemCount: number }>();
</script>

<template>
  <aside class="summary" aria-labelledby="resumen-titulo">
    <h2 id="resumen-titulo" class="summary__title">Resumen</h2>

    <dl class="summary__rows">
      <div class="summary__row">
        <dt>Productos</dt>
        <dd>{{ itemCount }}</dd>
      </div>
      <div class="summary__row summary__row--total">
        <dt>Total</dt>
        <dd class="rt-price">{{ formatCop(totalCop) }}</dd>
      </div>
    </dl>

    <p class="summary__note">
      El envío se acuerda por WhatsApp. No cobramos nada en la web: el pedido se cierra por chat.
    </p>

    <slot />
  </aside>
</template>

<style scoped>
.summary {
  padding: var(--rt-space-5);
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-lg);
  background: var(--rt-surface-muted);
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-4);
}

.summary__title {
  font-size: var(--rt-text-xl);
}

.summary__rows {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-2);
}

.summary__row {
  display: flex;
  justify-content: space-between;
  gap: var(--rt-space-4);
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}

.summary__row dd {
  margin: 0;
}

.summary__row--total {
  padding-top: var(--rt-space-3);
  border-top: 1px solid var(--rt-border);
  font-size: var(--rt-text-lg);
  color: var(--rt-color-text);
}

.summary__note {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}
</style>
