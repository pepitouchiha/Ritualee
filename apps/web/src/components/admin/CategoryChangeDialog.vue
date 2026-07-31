<script setup lang="ts">
import type { IncompatibleVariantDetail } from '@ritualee/shared';

import ConfirmDialog from './ConfirmDialog.vue';

/**
 * Caso borde de D9: `PATCH /admin/products/:id` devolvio
 * `409 INCOMPATIBLE_SIZE_GROUP` porque la categoria destino usa otro tipo de
 * tallaje.
 *
 * Nada se borra sin el clic explicito de «Eliminar esas variantes y mover el
 * producto»: se prefiere fricción explícita a pérdida silenciosa de datos.
 */
defineProps<{
  open: boolean;
  /** Mensaje tal cual lo devolvio el servidor. */
  message: string;
  variants: IncompatibleVariantDetail[];
  targetCategoryName: string;
  busy?: boolean;
  error?: string | null;
}>();

defineEmits<{ cancel: []; confirm: [] }>();
</script>

<template>
  <ConfirmDialog
    :open="open"
    title="Esta categoría usa otro tipo de tallaje"
    confirm-label="Eliminar esas variantes y mover el producto"
    cancel-label="Cancelar"
    :busy="busy"
    @cancel="$emit('cancel')"
    @confirm="$emit('confirm')"
  >
    <p class="dialog__lead">{{ message }}</p>

    <p class="dialog__explain">
      «{{ targetCategoryName }}» no admite las tallas de estas variantes. Si continúas, se
      eliminarán y después se moverá el producto. Si cancelas, todo queda como está.
    </p>

    <ul class="dialog__variants">
      <li v-for="variant in variants" :key="variant.variantId">
        <strong>{{ variant.sizeLabel }}</strong>
        · {{ variant.colorName }}
        <span class="dialog__group">({{ variant.sizeGroup }})</span>
      </li>
    </ul>

    <p v-if="error" class="dialog__error" role="alert">{{ error }}</p>
  </ConfirmDialog>
</template>

<style scoped>
.dialog__lead {
  margin-bottom: var(--rt-space-3);
}

.dialog__explain {
  margin-bottom: var(--rt-space-3);
  color: var(--rt-color-text-muted);
  font-size: var(--rt-text-sm);
}

.dialog__variants {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-1);
  padding: var(--rt-space-3);
  border-radius: var(--rt-radius-sm);
  background: var(--rt-surface-soft);
  font-size: var(--rt-text-sm);
  color: var(--rt-wine-600);
}

.dialog__group {
  color: var(--rt-color-text-muted);
}

.dialog__error {
  margin-top: var(--rt-space-3);
  color: var(--rt-color-danger);
  font-size: var(--rt-text-sm);
}
</style>
