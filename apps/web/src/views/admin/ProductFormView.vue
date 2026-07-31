<script setup lang="ts">
import type {
  AdminProductDetailDto,
  CategoryDto,
  ColorDto,
  IncompatibleVariantDetail,
  ValidationDetail,
} from '@ritualee/shared';
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import CategoryChangeDialog from '@/components/admin/CategoryChangeDialog.vue';
import ImageGrid from '@/components/admin/ImageGrid.vue';
import ImageUploader from '@/components/admin/ImageUploader.vue';
import ProductFields from '@/components/admin/ProductFields.vue';
import type { ProductFormModel } from '@/components/admin/ProductFields.vue';
import SoldOutSwitch from '@/components/admin/SoldOutSwitch.vue';
import VariantsEditor from '@/components/admin/VariantsEditor.vue';
import BaseButton from '@/components/common/BaseButton.vue';
import BaseSpinner from '@/components/common/BaseSpinner.vue';
import {
  createProduct,
  deleteVariant,
  fetchAdminCategories,
  fetchAdminColors,
  fetchAdminProduct,
  setProductSoldOut,
  updateProduct,
} from '@/services/admin.service';
import { ApiClientError } from '@/services/http';
import { useToastStore } from '@/stores/toast';

const route = useRoute();
const router = useRouter();
const toast = useToastStore();

const productId = computed(() => {
  const raw = route.params.id;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === 'string' && value !== '' ? value : null;
});

const isEditing = computed(() => productId.value !== null);

function emptyForm(): ProductFormModel {
  return {
    categoryId: '',
    name: '',
    slug: '',
    shortDescription: '',
    description: '',
    composition: '',
    careInstructions: '',
    priceCop: 0,
    isPublished: false,
  };
}

const form = ref<ProductFormModel>(emptyForm());
const product = ref<AdminProductDetailDto | null>(null);
const categories = ref<CategoryDto[]>([]);
const colors = ref<ColorDto[]>([]);

const loading = ref(false);
const saving = ref(false);
const loadError = ref<string | null>(null);
const saveError = ref<string | null>(null);
const fieldErrors = ref<ValidationDetail[]>([]);

/** Categoria original: se restaura si el usuario cancela el cambio (D9). */
const originalCategoryId = ref<string>('');

const selectedCategory = computed(
  () => categories.value.find((category) => category.id === form.value.categoryId) ?? null,
);

function toForm(dto: AdminProductDetailDto): ProductFormModel {
  return {
    categoryId: dto.categoryId,
    name: dto.name,
    slug: dto.slug,
    shortDescription: dto.shortDescription ?? '',
    description: dto.description ?? '',
    composition: dto.composition ?? '',
    careInstructions: dto.careInstructions ?? '',
    priceCop: dto.priceCop,
    isPublished: dto.isPublished,
  };
}

/** Cadena vacia -> `null`: el contrato distingue `undefined` de `null`. */
function orNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function toPayload() {
  return {
    categoryId: form.value.categoryId,
    name: form.value.name.trim(),
    ...(form.value.slug.trim() === '' ? {} : { slug: form.value.slug.trim() }),
    shortDescription: orNull(form.value.shortDescription),
    description: orNull(form.value.description),
    composition: orNull(form.value.composition),
    careInstructions: orNull(form.value.careInstructions),
    priceCop: form.value.priceCop,
    isPublished: form.value.isPublished,
  };
}

async function loadReferenceData(): Promise<void> {
  const [categoryList, colorList] = await Promise.all([fetchAdminCategories(), fetchAdminColors()]);
  categories.value = categoryList;
  colors.value = colorList;
}

async function load(): Promise<void> {
  loading.value = true;
  loadError.value = null;

  try {
    await loadReferenceData();

    if (productId.value !== null) {
      const dto = await fetchAdminProduct(productId.value);
      product.value = dto;
      form.value = toForm(dto);
      originalCategoryId.value = dto.categoryId;
    } else {
      product.value = null;
      form.value = emptyForm();
      originalCategoryId.value = '';
    }
  } catch (cause) {
    loadError.value =
      cause instanceof ApiClientError ? cause.message : 'No pudimos cargar el producto.';
  } finally {
    loading.value = false;
  }
}

watch(productId, () => void load(), { immediate: true });

/** Persiste el switch de agotado del producto (`PATCH .../sold-out`). */
async function saveProductSoldOut(isSoldOut: boolean): Promise<void> {
  const current = product.value;
  if (current === null) return;
  product.value = await setProductSoldOut(current.id, { isSoldOut });
}

/** Recarga solo el producto: variantes e imagenes vuelven frescas del servidor. */
async function refreshProduct(): Promise<void> {
  if (productId.value === null) return;
  try {
    const dto = await fetchAdminProduct(productId.value);
    product.value = dto;
    originalCategoryId.value = dto.categoryId;
  } catch (cause) {
    saveError.value =
      cause instanceof ApiClientError ? cause.message : 'No pudimos refrescar el producto.';
  }
}

// --- Guardado --------------------------------------------------------------

const conflict = ref<{ message: string; variants: IncompatibleVariantDetail[] } | null>(null);
const resolvingConflict = ref(false);
const conflictError = ref<string | null>(null);

function applyError(cause: unknown): void {
  if (!(cause instanceof ApiClientError)) {
    saveError.value = 'No pudimos guardar el producto.';
    return;
  }

  if (cause.code === 'VALIDATION_ERROR') {
    fieldErrors.value = cause.validationDetails;
    saveError.value = cause.message;
    return;
  }

  if (cause.code === 'INCOMPATIBLE_SIZE_GROUP') {
    conflict.value = { message: cause.message, variants: cause.incompatibleVariants };
    return;
  }

  saveError.value = cause.message;
}

async function save(): Promise<void> {
  saveError.value = null;
  fieldErrors.value = [];
  saving.value = true;

  try {
    if (productId.value === null) {
      const created = await createProduct(toPayload());
      toast.success('Producto creado. Ya puedes añadir variantes e imágenes.');
      await router.replace(`/admin/productos/${created.id}`);
    } else {
      const updated = await updateProduct(productId.value, toPayload());
      product.value = updated;
      originalCategoryId.value = updated.categoryId;
      toast.success('Cambios guardados.');
    }
  } catch (cause) {
    applyError(cause);
  } finally {
    saving.value = false;
  }
}

/** «Cancelar»: no se borra nada y la categoría del formulario vuelve atrás. */
function cancelConflict(): void {
  form.value = { ...form.value, categoryId: originalCategoryId.value };
  conflict.value = null;
  conflictError.value = null;
}

/**
 * «Eliminar esas variantes y mover»: DELETE explícito + reintento del PATCH.
 *
 * Los `DELETE` son irreversibles, así que en cuanto se aplican se cierra el
 * diálogo y se refresca el producto. Si después falla el `PATCH` (por ejemplo
 * porque el usuario cambió también el nombre y el slug colisiona), el error va
 * a `saveError` y el formulario queda en un estado coherente: las variantes ya
 * no existen y la pantalla lo refleja. Un segundo intento reintenta solo el
 * `PATCH`, nunca los `DELETE` sobre ids ya borrados.
 */
async function resolveConflict(): Promise<void> {
  const pending = conflict.value;
  if (pending === null || productId.value === null) return;

  resolvingConflict.value = true;
  conflictError.value = null;

  try {
    for (const variant of pending.variants) {
      await deleteVariant(variant.variantId);
    }
  } catch (cause) {
    conflictError.value =
      cause instanceof ApiClientError
        ? cause.message
        : 'No pudimos eliminar las variantes en conflicto.';
    resolvingConflict.value = false;
    await refreshProduct();
    return;
  }

  // Punto de no retorno: las variantes ya no existen. El diálogo se cierra
  // aquí para que ningún clic posterior pueda repetir los DELETE.
  conflict.value = null;
  await refreshProduct();

  try {
    const updated = await updateProduct(productId.value, toPayload());
    product.value = updated;
    originalCategoryId.value = updated.categoryId;
    toast.success('Variantes eliminadas y producto movido.');
  } catch (cause) {
    applyError(cause);
    toast.error('Eliminamos las variantes, pero el producto no se movió. Revisa el formulario.');
  } finally {
    resolvingConflict.value = false;
  }
}
</script>

<template>
  <section class="form-view">
    <header class="form-view__header">
      <h1 class="form-view__title">{{ isEditing ? 'Editar producto' : 'Nuevo producto' }}</h1>
      <BaseButton to="/admin/productos" variant="ghost" size="sm">Volver al listado</BaseButton>
    </header>

    <p v-if="loading" class="form-view__loading"><BaseSpinner label="Cargando…" /></p>

    <p v-else-if="loadError !== null" class="form-view__error" role="alert">{{ loadError }}</p>

    <div v-else class="form-view__layout">
      <form class="form-view__panel" @submit.prevent="save">
        <ProductFields
          v-model="form"
          :categories="categories"
          :server-errors="fieldErrors"
          :disabled="saving"
        />

        <div v-if="product !== null" class="form-view__sold-out">
          <SoldOutSwitch
            :model-value="product.isSoldOut"
            scope="product"
            label="Producto agotado"
            :save="saveProductSoldOut"
            @error="saveError = $event"
          />
        </div>

        <p v-if="saveError !== null" class="form-view__error" role="alert">{{ saveError }}</p>

        <div class="form-view__actions">
          <BaseButton type="submit" :loading="saving">
            {{ isEditing ? 'Guardar cambios' : 'Crear producto' }}
          </BaseButton>
        </div>
      </form>

      <div class="form-view__panel">
        <VariantsEditor
          :product-id="productId"
          :category-id="form.categoryId === '' ? null : form.categoryId"
          :category-size-group="selectedCategory?.sizeGroup ?? null"
          :colors="colors"
          :variants="product?.variants ?? []"
          @changed="refreshProduct"
        />

        <section class="form-view__images" aria-labelledby="imagenes-titulo">
          <h2 id="imagenes-titulo" class="form-view__section-title">Imágenes</h2>

          <p v-if="productId === null" class="form-view__notice">
            Guarda el producto para poder subir imágenes.
          </p>

          <template v-else>
            <ImageUploader :product-id="productId" @uploaded="refreshProduct" />
            <ImageGrid
              :product-id="productId"
              :images="product?.images ?? []"
              :colors="colors"
              @changed="refreshProduct"
            />
          </template>
        </section>
      </div>
    </div>

    <CategoryChangeDialog
      :open="conflict !== null"
      :message="conflict?.message ?? ''"
      :variants="conflict?.variants ?? []"
      :target-category-name="selectedCategory?.name ?? 'la categoría destino'"
      :busy="resolvingConflict"
      :error="conflictError"
      @cancel="cancelConflict"
      @confirm="resolveConflict"
    />
  </section>
</template>

<style scoped>
.form-view__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--rt-space-4);
  margin-bottom: var(--rt-space-5);
}

.form-view__title {
  font-size: var(--rt-text-2xl);
}

.form-view__layout {
  display: grid;
  gap: var(--rt-space-6);
  align-items: start;
}

.form-view__panel {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-5);
}

.form-view__sold-out {
  padding: var(--rt-space-4);
  border: 1px solid var(--rt-border-subtle);
  border-radius: var(--rt-radius-md);
  background: var(--rt-white);
}

.form-view__section-title {
  font-size: var(--rt-text-xl);
  margin-bottom: var(--rt-space-3);
}

.form-view__images {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-3);
}

.form-view__notice {
  padding: var(--rt-space-4);
  border: 1px dashed var(--rt-border);
  border-radius: var(--rt-radius-md);
  color: var(--rt-color-text-muted);
  background: var(--rt-white);
}

.form-view__loading {
  padding: var(--rt-space-5);
}

.form-view__error {
  padding: var(--rt-space-3);
  border-radius: var(--rt-radius-sm);
  background: #fdf0f2;
  color: var(--rt-color-danger);
  font-size: var(--rt-text-sm);
}

.form-view__actions {
  display: flex;
  gap: var(--rt-space-3);
}

@media (min-width: 1100px) {
  .form-view__layout {
    grid-template-columns: minmax(0, 420px) minmax(0, 1fr);
    gap: var(--rt-space-7);
  }
}
</style>
