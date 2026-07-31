<script setup lang="ts">
import type { CategoryDto, IncompatibleVariantDetail, UpsertCategoryInput } from '@ritualee/shared';
import { computed, ref } from 'vue';

import AdminModal from '@/components/admin/AdminModal.vue';
import CategoryForm from '@/components/admin/CategoryForm.vue';
import ConfirmDialog from '@/components/admin/ConfirmDialog.vue';
import DataTable from '@/components/admin/DataTable.vue';
import type { DataTableColumn } from '@/components/admin/DataTable.vue';
import EmptyState from '@/components/admin/EmptyState.vue';
import BaseButton from '@/components/common/BaseButton.vue';
import BaseSpinner from '@/components/common/BaseSpinner.vue';
import { SIZE_GROUP_LABELS } from '@/composables/useSizeOptions';
import { useAsync } from '@/composables/useAsync';
import {
  createCategory,
  deleteCategory,
  fetchAdminCategories,
  updateCategory,
} from '@/services/admin.service';
import { ApiClientError } from '@/services/http';
import { useToastStore } from '@/stores/toast';

const toast = useToastStore();

const {
  data: categories,
  error: loadError,
  loading,
  run: reload,
} = useAsync((signal) => fetchAdminCategories(signal));

const rows = computed(() => categories.value ?? []);

const COLUMNS: DataTableColumn[] = [
  { key: 'name', label: 'Categoría' },
  { key: 'slug', label: 'Slug', secondary: true },
  { key: 'sizeGroup', label: 'Tallaje' },
  { key: 'isActive', label: 'Estado' },
  { key: 'products', label: 'Productos', align: 'end' },
  { key: 'actions', label: 'Acciones', align: 'end' },
];

// --- Alta / edicion --------------------------------------------------------

const editing = ref<CategoryDto | null>(null);
const modalOpen = ref(false);
const saving = ref(false);
const formError = ref<string | null>(null);
/** Variantes en conflicto del `409 INCOMPATIBLE_SIZE_GROUP` (D9). */
const conflictVariants = ref<IncompatibleVariantDetail[]>([]);

function openCreate(): void {
  editing.value = null;
  formError.value = null;
  conflictVariants.value = [];
  modalOpen.value = true;
}

function openEdit(category: CategoryDto): void {
  editing.value = category;
  formError.value = null;
  conflictVariants.value = [];
  modalOpen.value = true;
}

async function submit(payload: UpsertCategoryInput): Promise<void> {
  formError.value = null;
  conflictVariants.value = [];
  saving.value = true;

  try {
    if (editing.value === null) {
      await createCategory(payload);
      toast.success('Categoría creada.');
    } else {
      await updateCategory(editing.value.id, payload);
      toast.success('Categoría actualizada.');
    }
    modalOpen.value = false;
    await reload();
  } catch (cause) {
    if (cause instanceof ApiClientError) {
      formError.value = cause.message;
      // Aqui NO se ofrece borrado masivo: el radio de impacto es toda una
      // categoria, asi que la administradora va producto por producto.
      conflictVariants.value = cause.incompatibleVariants;
    } else {
      formError.value = 'No pudimos guardar la categoría.';
    }
  } finally {
    saving.value = false;
  }
}

// --- Borrado ---------------------------------------------------------------

const pendingDelete = ref<CategoryDto | null>(null);
const deleting = ref(false);
const deleteError = ref<string | null>(null);

async function confirmDelete(): Promise<void> {
  const target = pendingDelete.value;
  if (target === null) return;

  deleteError.value = null;
  deleting.value = true;
  try {
    await deleteCategory(target.id);
    toast.success(`«${target.name}» se eliminó.`);
    pendingDelete.value = null;
    await reload();
  } catch (cause) {
    // `productCount` cuenta SOLO productos publicados, asi que no sirve para
    // este mensaje: una categoria con 3 borradores devuelve 409 y diria
    // «tiene 0 productos». Se redacta sin cifra y avisando de los borradores.
    deleteError.value =
      cause instanceof ApiClientError && cause.code === 'CATEGORY_NOT_EMPTY'
        ? 'Esta categoría todavía tiene productos asociados, incluidos los borradores que no se ven en el catálogo. Muévelos a otra categoría o elimínalos primero.'
        : cause instanceof ApiClientError
          ? cause.message
          : 'No pudimos eliminar la categoría.';
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <section>
    <header class="head">
      <h1 class="head__title">Categorías</h1>
      <BaseButton size="sm" @click="openCreate">Nueva categoría</BaseButton>
    </header>

    <p v-if="loading"><BaseSpinner label="Cargando categorías…" /></p>

    <div v-else-if="loadError !== null" class="error-box" role="alert">
      <p>{{ loadError.message }}</p>
      <BaseButton size="sm" variant="secondary" @click="reload">Reintentar</BaseButton>
    </div>

    <EmptyState
      v-else-if="rows.length === 0"
      title="Todavía no hay categorías"
      description="Crea la primera para poder clasificar los productos."
    >
      <BaseButton size="sm" @click="openCreate">Nueva categoría</BaseButton>
    </EmptyState>

    <DataTable
      v-else
      :columns="COLUMNS"
      :rows="rows"
      :row-key="(row) => row.id"
      caption="Categorías del catálogo"
    >
      <template #cell-name="{ row }">{{ row.name }}</template>
      <template #cell-slug="{ row }">
        <code>{{ row.slug }}</code>
      </template>
      <template #cell-sizeGroup="{ row }">{{ SIZE_GROUP_LABELS[row.sizeGroup] }}</template>
      <template #cell-isActive="{ row }">
        <span class="state" :class="row.isActive ? 'state--on' : 'state--off'">
          {{ row.isActive ? 'Activa' : 'Oculta' }}
        </span>
      </template>
      <template #cell-products="{ row }">{{ row.productCount }}</template>
      <template #cell-actions="{ row }">
        <div class="row-actions">
          <button type="button" class="row-actions__edit" @click="openEdit(row)">Editar</button>
          <button type="button" class="row-actions__delete" @click="pendingDelete = row">
            Eliminar
          </button>
        </div>
      </template>
    </DataTable>

    <AdminModal
      :open="modalOpen"
      :title="editing === null ? 'Nueva categoría' : `Editar «${editing.name}»`"
      @close="modalOpen = false"
    >
      <CategoryForm
        :category="editing"
        :busy="saving"
        :error="formError"
        @submit="submit"
        @cancel="modalOpen = false"
      />

      <div v-if="conflictVariants.length > 0" class="conflict">
        <p class="conflict__title">Variantes en conflicto:</p>
        <ul class="conflict__list">
          <li v-for="variant in conflictVariants" :key="variant.variantId">
            {{ variant.sizeLabel }} · {{ variant.colorName }}
          </li>
        </ul>
        <p class="conflict__hint">Ajusta o elimina esas variantes primero.</p>
      </div>
    </AdminModal>

    <ConfirmDialog
      :open="pendingDelete !== null"
      title="¿Eliminar esta categoría?"
      :message="pendingDelete === null ? '' : `Se eliminará «${pendingDelete.name}».`"
      confirm-label="Eliminar"
      :busy="deleting"
      @cancel="
        pendingDelete = null;
        deleteError = null;
      "
      @confirm="confirmDelete"
    >
      <p v-if="deleteError !== null" class="conflict__hint" role="alert">{{ deleteError }}</p>
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--rt-space-4);
  margin-bottom: var(--rt-space-5);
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

.state {
  display: inline-block;
  padding: 2px var(--rt-space-3);
  border-radius: var(--rt-radius-pill);
  font-size: var(--rt-text-xs);
}

.state--on {
  background: #e7f2ec;
  color: #245741;
}

.state--off {
  background: var(--rt-surface-muted);
  color: var(--rt-color-text-muted);
  box-shadow: inset 0 0 0 1px var(--rt-border-subtle);
}

.row-actions {
  display: inline-flex;
  gap: var(--rt-space-3);
}

.row-actions__edit,
.row-actions__delete {
  border: 0;
  background: transparent;
  text-decoration: underline;
  font-size: inherit;
  padding: 0;
}

.row-actions__edit {
  color: var(--rt-color-primary);
}

.row-actions__delete {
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

.conflict__list {
  margin-top: var(--rt-space-2);
  display: grid;
  gap: var(--rt-space-1);
}

.conflict__hint {
  margin-top: var(--rt-space-2);
  color: var(--rt-color-danger);
}
</style>
