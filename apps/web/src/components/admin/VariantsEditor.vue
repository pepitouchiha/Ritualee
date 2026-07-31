<script setup lang="ts">
import type { CategorySizeGroup, ColorDto, ProductVariantDto, SizeDto } from '@ritualee/shared';
import { computed, onBeforeUnmount, ref, watch } from 'vue';

import ConfirmDialog from './ConfirmDialog.vue';
import VariantRow from './VariantRow.vue';
import BaseButton from '@/components/common/BaseButton.vue';
import { filterSizesForCategory, groupSizes } from '@/composables/useSizeOptions';
import { createVariant, deleteVariant, fetchAdminSizes } from '@/services/admin.service';
import { ApiClientError } from '@/services/http';

const props = defineProps<{
  productId: string | null;
  categoryId: string | null;
  /** Grupo de tallas de la categoria elegida; red de seguridad de D9. */
  categorySizeGroup: CategorySizeGroup | null;
  colors: ColorDto[];
  variants: ProductVariantDto[];
}>();

const emit = defineEmits<{ changed: [] }>();

const sizes = ref<SizeDto[]>([]);
const loadingSizes = ref(false);
/**
 * Un fallo al cargar las tallas NO puede parecerse a «esta categoria no tiene
 * tallas»: con la lista vacia y sin aviso, la administradora crearia
 * duplicados creyendo que no existen.
 */
const sizesError = ref<string | null>(null);

/** Cancela la peticion anterior: gana la ultima pedida, no la ultima en llegar. */
let sizesController: AbortController | null = null;

/**
 * Las tallas se piden SIEMPRE por categoria (`?forCategory=`) y se refrescan
 * cuando la administradora la cambia: nunca debe aparecer «37» al editar una
 * pijama ni «XL» al editar unas pantuflas (D9).
 */
async function loadSizes(): Promise<void> {
  sizesController?.abort();

  if (props.categoryId === null) {
    sizes.value = [];
    sizesError.value = null;
    return;
  }

  const controller = new AbortController();
  sizesController = controller;

  loadingSizes.value = true;
  sizesError.value = null;
  try {
    sizes.value = await fetchAdminSizes({ forCategory: props.categoryId }, controller.signal);
  } catch (cause) {
    if (controller.signal.aborted) return;
    sizes.value = [];
    sizesError.value =
      cause instanceof ApiClientError ? cause.message : 'No pudimos cargar las tallas.';
  } finally {
    if (!controller.signal.aborted) loadingSizes.value = false;
  }
}

watch(() => props.categoryId, loadSizes, { immediate: true });
onBeforeUnmount(() => sizesController?.abort());

/** Red de seguridad en cliente con la regla compartida; no se reimplementa. */
const allowedSizes = computed(() => filterSizesForCategory(sizes.value, props.categorySizeGroup));
const sizeBuckets = computed(() => groupSizes(allowedSizes.value));

const enabled = computed(() => props.productId !== null && props.categoryId !== null);

// --- Alta de variante ------------------------------------------------------

const newSizeId = ref('');
const newColorId = ref('');
const newSku = ref('');
const creating = ref(false);
const createError = ref<string | null>(null);

async function add(): Promise<void> {
  if (props.productId === null || newSizeId.value === '' || newColorId.value === '') return;

  createError.value = null;
  creating.value = true;
  try {
    await createVariant(props.productId, {
      sizeId: newSizeId.value,
      colorId: newColorId.value,
      sku: newSku.value.trim() === '' ? null : newSku.value.trim(),
    });
    newSizeId.value = '';
    newColorId.value = '';
    newSku.value = '';
    emit('changed');
  } catch (cause) {
    // Duplicados y tallas de otro grupo llegan como 409 con mensaje util.
    createError.value =
      cause instanceof ApiClientError ? cause.message : 'No pudimos crear la variante.';
  } finally {
    creating.value = false;
  }
}

// --- Borrado con confirmacion ---------------------------------------------

const pendingDelete = ref<ProductVariantDto | null>(null);
const deleting = ref(false);
const deleteError = ref<string | null>(null);

async function confirmDelete(): Promise<void> {
  const target = pendingDelete.value;
  if (target === null) return;

  deleteError.value = null;
  deleting.value = true;
  try {
    await deleteVariant(target.id);
    pendingDelete.value = null;
    emit('changed');
  } catch (cause) {
    deleteError.value =
      cause instanceof ApiClientError ? cause.message : 'No pudimos eliminar la variante.';
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <section class="variants" aria-labelledby="variantes-titulo">
    <h2 id="variantes-titulo" class="variants__title">Variantes</h2>

    <p v-if="productId === null" class="variants__notice">
      Guarda el producto primero: las variantes necesitan que exista para poder asociarse.
    </p>

    <p v-else-if="categoryId === null" class="variants__notice">
      Elige una categoría para ver las tallas disponibles.
    </p>

    <template v-else>
      <div v-if="sizesError !== null" class="variants__load-error" role="alert">
        <p>No pudimos cargar las tallas de esta categoría: {{ sizesError }}</p>
        <p class="variants__load-error-hint">
          No es que la categoría no tenga tallas; no hemos podido consultarlas.
        </p>
        <BaseButton size="sm" variant="secondary" @click="loadSizes">Reintentar</BaseButton>
      </div>

      <p v-else-if="!loadingSizes && allowedSizes.length === 0" class="variants__notice">
        Esta categoría no tiene ninguna talla compatible todavía. Créalas en «Colores y tallas».
      </p>

      <table class="variants__table">
        <caption class="rt-visually-hidden">
          Variantes de talla y color del producto
        </caption>
        <thead>
          <tr>
            <th scope="col">Talla</th>
            <th scope="col">Color</th>
            <th scope="col">SKU</th>
            <th scope="col">Agotada</th>
            <th scope="col" class="variants__actions-header">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <VariantRow
            v-for="variant in variants"
            :key="variant.id"
            :variant="variant"
            :sizes="allowedSizes"
            :colors="colors"
            @changed="emit('changed')"
            @request-delete="pendingDelete = variant"
          />

          <tr v-if="variants.length === 0">
            <td colspan="5" class="variants__empty">
              Todavía no hay variantes. Añade al menos una talla y color para poder vender.
            </td>
          </tr>
        </tbody>
      </table>

      <form class="variants__new" @submit.prevent="add">
        <div class="rt-field">
          <label class="rt-label" for="nueva-talla">Talla</label>
          <select
            id="nueva-talla"
            v-model="newSizeId"
            class="rt-control variants__control"
            :disabled="!enabled || loadingSizes"
            required
          >
            <option value="" disabled>Elige…</option>
            <optgroup v-for="bucket in sizeBuckets" :key="bucket.group" :label="bucket.label">
              <option v-for="size in bucket.sizes" :key="size.id" :value="size.id">
                {{ size.label }}
              </option>
            </optgroup>
          </select>
        </div>

        <div class="rt-field">
          <label class="rt-label" for="nuevo-color">Color</label>
          <select
            id="nuevo-color"
            v-model="newColorId"
            class="rt-control variants__control"
            :disabled="!enabled"
            required
          >
            <option value="" disabled>Elige…</option>
            <option v-for="color in colors" :key="color.id" :value="color.id">
              {{ color.name }}
            </option>
          </select>
        </div>

        <div class="rt-field">
          <label class="rt-label" for="nuevo-sku">SKU (opcional)</label>
          <input
            id="nuevo-sku"
            v-model="newSku"
            class="rt-control variants__control"
            type="text"
            :disabled="!enabled"
          />
        </div>

        <BaseButton
          type="submit"
          size="sm"
          :loading="creating"
          :disabled="!enabled || sizesError !== null || newSizeId === '' || newColorId === ''"
        >
          Añadir variante
        </BaseButton>
      </form>

      <p v-if="createError !== null" class="variants__error" role="alert">{{ createError }}</p>
    </template>

    <ConfirmDialog
      :open="pendingDelete !== null"
      title="¿Eliminar esta variante?"
      :message="
        pendingDelete === null
          ? ''
          : `Se eliminará ${pendingDelete.size.label} · ${pendingDelete.color.name}.`
      "
      confirm-label="Eliminar"
      :busy="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmDelete"
    >
      <p v-if="deleteError !== null" class="variants__error" role="alert">{{ deleteError }}</p>
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.variants {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-4);
}

.variants__title {
  font-size: var(--rt-text-xl);
}

.variants__notice {
  padding: var(--rt-space-4);
  border: 1px dashed var(--rt-border);
  border-radius: var(--rt-radius-md);
  color: var(--rt-color-text-muted);
  background: var(--rt-white);
}

.variants__table {
  width: 100%;
  border-collapse: collapse;
  background: var(--rt-white);
  border: 1px solid var(--rt-border-subtle);
  border-radius: var(--rt-radius-md);
  font-size: var(--rt-text-sm);
}

.variants__table th,
.variants__table :deep(td) {
  padding: var(--rt-space-2) var(--rt-space-3);
  text-align: start;
  border-bottom: 1px solid var(--rt-border-subtle);
}

.variants__table th {
  font-weight: 400;
  color: var(--rt-color-text-muted);
  background: var(--rt-surface-muted);
}

.variants__actions-header {
  text-align: end;
}

.variants__empty {
  color: var(--rt-color-text-muted);
}

.variants__new {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--rt-space-3);
  padding: var(--rt-space-4);
  border: 1px solid var(--rt-border-subtle);
  border-radius: var(--rt-radius-md);
  background: var(--rt-white);
}

.variants__control {
  width: auto;
  min-width: 150px;
  padding: var(--rt-space-2);
}

.variants__error {
  color: var(--rt-color-danger);
  font-size: var(--rt-text-sm);
}

.variants__load-error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--rt-space-2);
  padding: var(--rt-space-4);
  border: 1px solid var(--rt-color-danger);
  border-radius: var(--rt-radius-md);
  background: var(--rt-white);
  color: var(--rt-color-danger);
  font-size: var(--rt-text-sm);
}

.variants__load-error-hint {
  color: var(--rt-color-text-muted);
}
</style>
