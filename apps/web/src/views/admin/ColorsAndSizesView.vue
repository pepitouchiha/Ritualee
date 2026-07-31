<script setup lang="ts">
import type {
  ColorDto,
  IncompatibleVariantDetail,
  SizeDto,
  UpsertColorInput,
  UpsertSizeInput,
} from '@ritualee/shared';
import { computed, ref } from 'vue';

import AdminModal from '@/components/admin/AdminModal.vue';
import ColorDot from '@/components/admin/ColorDot.vue';
import ColorForm from '@/components/admin/ColorForm.vue';
import ConfirmDialog from '@/components/admin/ConfirmDialog.vue';
import EmptyState from '@/components/admin/EmptyState.vue';
import SizeForm from '@/components/admin/SizeForm.vue';
import BaseButton from '@/components/common/BaseButton.vue';
import BaseSpinner from '@/components/common/BaseSpinner.vue';
import { useAsync } from '@/composables/useAsync';
import { groupSizes } from '@/composables/useSizeOptions';
import {
  createColor,
  createSize,
  deleteColor,
  deleteSize,
  fetchAdminColors,
  fetchAdminSizes,
  updateColor,
  updateSize,
} from '@/services/admin.service';
import { ApiClientError } from '@/services/http';
import { useToastStore } from '@/stores/toast';

const toast = useToastStore();

const {
  data: colors,
  error: colorsError,
  loading: colorsLoading,
  run: reloadColors,
} = useAsync((signal) => fetchAdminColors(signal));

const {
  data: sizes,
  error: sizesError,
  loading: sizesLoading,
  run: reloadSizes,
} = useAsync((signal) => fetchAdminSizes({}, signal));

/** El listado de tallas se muestra AGRUPADO por grupo, no como lista plana. */
const sizeBuckets = computed(() => groupSizes(sizes.value ?? []));

function describe(cause: unknown, fallback: string): string {
  return cause instanceof ApiClientError ? cause.message : fallback;
}

// --- Colores ---------------------------------------------------------------

const colorModal = ref(false);
const editingColor = ref<ColorDto | null>(null);
const colorSaving = ref(false);
const colorError = ref<string | null>(null);

function openColor(color: ColorDto | null): void {
  editingColor.value = color;
  colorError.value = null;
  colorModal.value = true;
}

async function submitColor(payload: UpsertColorInput): Promise<void> {
  colorError.value = null;
  colorSaving.value = true;
  try {
    if (editingColor.value === null) {
      await createColor(payload);
      toast.success('Color creado.');
    } else {
      await updateColor(editingColor.value.id, payload);
      toast.success('Color actualizado.');
    }
    colorModal.value = false;
    await reloadColors();
  } catch (cause) {
    colorError.value = describe(cause, 'No pudimos guardar el color.');
  } finally {
    colorSaving.value = false;
  }
}

const pendingColorDelete = ref<ColorDto | null>(null);
const colorDeleting = ref(false);
const colorDeleteError = ref<string | null>(null);

async function confirmColorDelete(): Promise<void> {
  const target = pendingColorDelete.value;
  if (target === null) return;

  colorDeleteError.value = null;
  colorDeleting.value = true;
  try {
    await deleteColor(target.id);
    toast.success(`«${target.name}» se eliminó.`);
    pendingColorDelete.value = null;
    await reloadColors();
  } catch (cause) {
    colorDeleteError.value = describe(cause, 'No pudimos eliminar el color.');
  } finally {
    colorDeleting.value = false;
  }
}

// --- Tallas ----------------------------------------------------------------

const sizeModal = ref(false);
const editingSize = ref<SizeDto | null>(null);
const sizeSaving = ref(false);
const sizeError = ref<string | null>(null);
const sizeConflicts = ref<IncompatibleVariantDetail[]>([]);

function openSize(size: SizeDto | null): void {
  editingSize.value = size;
  sizeError.value = null;
  sizeConflicts.value = [];
  sizeModal.value = true;
}

async function submitSize(payload: UpsertSizeInput): Promise<void> {
  sizeError.value = null;
  sizeConflicts.value = [];
  sizeSaving.value = true;
  try {
    if (editingSize.value === null) {
      await createSize(payload);
      toast.success('Talla creada.');
    } else {
      await updateSize(editingSize.value.id, payload);
      toast.success('Talla actualizada.');
    }
    sizeModal.value = false;
    await reloadSizes();
  } catch (cause) {
    sizeError.value = describe(cause, 'No pudimos guardar la talla.');
    if (cause instanceof ApiClientError) sizeConflicts.value = cause.incompatibleVariants;
  } finally {
    sizeSaving.value = false;
  }
}

const pendingSizeDelete = ref<SizeDto | null>(null);
const sizeDeleting = ref(false);
const sizeDeleteError = ref<string | null>(null);

async function confirmSizeDelete(): Promise<void> {
  const target = pendingSizeDelete.value;
  if (target === null) return;

  sizeDeleteError.value = null;
  sizeDeleting.value = true;
  try {
    await deleteSize(target.id);
    toast.success(`«${target.label}» se eliminó.`);
    pendingSizeDelete.value = null;
    await reloadSizes();
  } catch (cause) {
    sizeDeleteError.value = describe(cause, 'No pudimos eliminar la talla.');
  } finally {
    sizeDeleting.value = false;
  }
}
</script>

<template>
  <div class="page">
    <section aria-labelledby="colores-titulo">
      <header class="head">
        <h1 id="colores-titulo" class="head__title">Colores</h1>
        <BaseButton size="sm" @click="openColor(null)">Nuevo color</BaseButton>
      </header>

      <p v-if="colorsLoading"><BaseSpinner label="Cargando colores…" /></p>

      <div v-else-if="colorsError !== null" class="error-box" role="alert">
        <p>{{ colorsError.message }}</p>
        <BaseButton size="sm" variant="secondary" @click="reloadColors">Reintentar</BaseButton>
      </div>

      <EmptyState
        v-else-if="(colors ?? []).length === 0"
        title="Todavía no hay colores"
        description="Cada color guarda su hex para el swatch del catálogo."
      >
        <BaseButton size="sm" @click="openColor(null)">Nuevo color</BaseButton>
      </EmptyState>

      <ul v-else class="chips">
        <li v-for="color in colors ?? []" :key="color.id" class="chip">
          <ColorDot :hex="color.hex" :hex-secondary="color.hexSecondary" :name="color.name" />
          <span class="chip__name">{{ color.name }}</span>
          <code class="chip__hex">{{ color.hex }}</code>
          <button type="button" class="chip__action" @click="openColor(color)">Editar</button>
          <button
            type="button"
            class="chip__action chip__action--danger"
            @click="pendingColorDelete = color"
          >
            Eliminar
          </button>
        </li>
      </ul>
    </section>

    <section aria-labelledby="tallas-titulo">
      <header class="head">
        <h2 id="tallas-titulo" class="head__title">Tallas</h2>
        <BaseButton size="sm" @click="openSize(null)">Nueva talla</BaseButton>
      </header>

      <p v-if="sizesLoading"><BaseSpinner label="Cargando tallas…" /></p>

      <div v-else-if="sizesError !== null" class="error-box" role="alert">
        <p>{{ sizesError.message }}</p>
        <BaseButton size="sm" variant="secondary" @click="reloadSizes">Reintentar</BaseButton>
      </div>

      <EmptyState
        v-else-if="sizeBuckets.length === 0"
        title="Todavía no hay tallas"
        description="Crea al menos una para poder configurar variantes."
      >
        <BaseButton size="sm" @click="openSize(null)">Nueva talla</BaseButton>
      </EmptyState>

      <div v-else class="buckets">
        <section v-for="bucket in sizeBuckets" :key="bucket.group" class="bucket">
          <h3 class="bucket__title">{{ bucket.label }}</h3>
          <ul class="chips">
            <li v-for="size in bucket.sizes" :key="size.id" class="chip">
              <strong class="chip__code">{{ size.code }}</strong>
              <span class="chip__name">{{ size.label }}</span>
              <button type="button" class="chip__action" @click="openSize(size)">Editar</button>
              <button
                type="button"
                class="chip__action chip__action--danger"
                @click="pendingSizeDelete = size"
              >
                Eliminar
              </button>
            </li>
          </ul>
        </section>
      </div>
    </section>

    <AdminModal
      :open="colorModal"
      :title="editingColor === null ? 'Nuevo color' : `Editar «${editingColor.name}»`"
      @close="colorModal = false"
    >
      <ColorForm
        :color="editingColor"
        :busy="colorSaving"
        :error="colorError"
        @submit="submitColor"
        @cancel="colorModal = false"
      />
    </AdminModal>

    <AdminModal
      :open="sizeModal"
      :title="editingSize === null ? 'Nueva talla' : `Editar «${editingSize.label}»`"
      @close="sizeModal = false"
    >
      <SizeForm
        :size="editingSize"
        :busy="sizeSaving"
        :error="sizeError"
        @submit="submitSize"
        @cancel="sizeModal = false"
      />

      <div v-if="sizeConflicts.length > 0" class="conflict">
        <p class="conflict__title">Variantes en conflicto:</p>
        <ul>
          <li v-for="variant in sizeConflicts" :key="variant.variantId">
            {{ variant.sizeLabel }} · {{ variant.colorName }}
          </li>
        </ul>
        <p class="conflict__hint">Ajusta o elimina esas variantes primero.</p>
      </div>
    </AdminModal>

    <ConfirmDialog
      :open="pendingColorDelete !== null"
      title="¿Eliminar este color?"
      :message="pendingColorDelete === null ? '' : `Se eliminará «${pendingColorDelete.name}».`"
      confirm-label="Eliminar"
      :busy="colorDeleting"
      @cancel="
        pendingColorDelete = null;
        colorDeleteError = null;
      "
      @confirm="confirmColorDelete"
    >
      <p v-if="colorDeleteError !== null" class="conflict__hint" role="alert">
        {{ colorDeleteError }}
      </p>
    </ConfirmDialog>

    <ConfirmDialog
      :open="pendingSizeDelete !== null"
      title="¿Eliminar esta talla?"
      :message="pendingSizeDelete === null ? '' : `Se eliminará «${pendingSizeDelete.label}».`"
      confirm-label="Eliminar"
      :busy="sizeDeleting"
      @cancel="
        pendingSizeDelete = null;
        sizeDeleteError = null;
      "
      @confirm="confirmSizeDelete"
    >
      <p v-if="sizeDeleteError !== null" class="conflict__hint" role="alert">
        {{ sizeDeleteError }}
      </p>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--rt-space-8);
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--rt-space-4);
  margin-bottom: var(--rt-space-4);
}

.head__title {
  font-size: var(--rt-text-2xl);
}

.error-box {
  display: flex;
  align-items: center;
  gap: var(--rt-space-3);
  padding: var(--rt-space-4);
  border: 1px solid var(--rt-color-danger);
  border-radius: var(--rt-radius-md);
  color: var(--rt-color-danger);
  background: var(--rt-white);
}

.buckets {
  display: grid;
  gap: var(--rt-space-5);
}

.bucket__title {
  font-family: var(--rt-font-body);
  font-size: var(--rt-text-sm);
  letter-spacing: var(--rt-tracking-wider);
  text-transform: uppercase;
  color: var(--rt-color-text-muted);
  margin-bottom: var(--rt-space-2);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rt-space-2);
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: var(--rt-space-2);
  padding: var(--rt-space-2) var(--rt-space-3);
  border: 1px solid var(--rt-border-subtle);
  border-radius: var(--rt-radius-pill);
  background: var(--rt-white);
  font-size: var(--rt-text-sm);
}

.chip__code {
  min-width: 28px;
  text-align: center;
}

.chip__hex {
  color: var(--rt-color-text-muted);
  font-size: var(--rt-text-xs);
}

.chip__action {
  border: 0;
  background: transparent;
  color: var(--rt-color-primary);
  text-decoration: underline;
  font-size: var(--rt-text-xs);
  padding: 0;
}

.chip__action--danger {
  color: var(--rt-color-danger);
}

.conflict {
  margin-top: var(--rt-space-4);
  padding: var(--rt-space-3);
  border-radius: var(--rt-radius-sm);
  background: var(--rt-surface-soft);
  color: var(--rt-wine-600);
  font-size: var(--rt-text-sm);
}

.conflict__title {
  font-weight: 500;
}

.conflict__hint {
  margin-top: var(--rt-space-2);
  color: var(--rt-color-danger);
}
</style>
