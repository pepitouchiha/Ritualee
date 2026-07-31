<script setup lang="ts">
import type { AdminProductListItemDto } from '@ritualee/shared';
import { formatCop } from '@ritualee/shared';
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';

import ConfirmDialog from '@/components/admin/ConfirmDialog.vue';
import DataTable from '@/components/admin/DataTable.vue';
import type { DataTableColumn } from '@/components/admin/DataTable.vue';
import EmptyState from '@/components/admin/EmptyState.vue';
import StatusPill from '@/components/admin/StatusPill.vue';
import BaseButton from '@/components/common/BaseButton.vue';
import BaseSpinner from '@/components/common/BaseSpinner.vue';
import PaginationNav from '@/components/storefront/PaginationNav.vue';
import { useAsync } from '@/composables/useAsync';
import type { AdminProductState } from '@/services/admin.service';
import { deleteProduct, fetchAdminProducts, PRODUCT_STATES } from '@/services/admin.service';
import { ApiClientError } from '@/services/http';
import { useToastStore } from '@/stores/toast';

const toast = useToastStore();

const search = ref('');
const estado = ref<AdminProductState>('todos');
const page = ref(1);

const STATE_LABELS: Record<AdminProductState, string> = {
  todos: 'Todos',
  publicados: 'Publicados',
  borradores: 'Borradores',
  agotados: 'Agotados',
};

const COLUMNS: DataTableColumn[] = [
  { key: 'image', label: '' },
  { key: 'name', label: 'Producto' },
  { key: 'category', label: 'Categoría', secondary: true },
  { key: 'price', label: 'Precio', align: 'end' },
  { key: 'variants', label: 'Variantes', align: 'end', secondary: true },
  { key: 'status', label: 'Estado' },
  { key: 'updated', label: 'Actualizado', secondary: true },
  { key: 'actions', label: 'Acciones', align: 'end' },
];

const {
  data: pageData,
  error,
  loading,
  run: reload,
} = useAsync((signal) =>
  fetchAdminProducts(
    {
      q: search.value.trim() === '' ? undefined : search.value.trim(),
      estado: estado.value,
      page: page.value,
      pageSize: 20,
    },
    signal,
  ),
);

const rows = computed(() => pageData.value?.items ?? []);
const totalPages = computed(() => pageData.value?.totalPages ?? 0);
const hasFilters = computed(() => search.value.trim() !== '' || estado.value !== 'todos');

watch([estado, page], () => void reload());

function onSearch(): void {
  page.value = 1;
  void reload();
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('es-CO');
}

// --- Borrado con confirmacion ---------------------------------------------

const pendingDelete = ref<AdminProductListItemDto | null>(null);
const deleting = ref(false);

async function confirmDelete(): Promise<void> {
  const target = pendingDelete.value;
  if (target === null) return;

  deleting.value = true;
  try {
    await deleteProduct(target.id);
    toast.success(`«${target.name}» se eliminó.`);
    pendingDelete.value = null;
    await reload();
  } catch (cause) {
    toast.error(
      cause instanceof ApiClientError ? cause.message : 'No pudimos eliminar el producto.',
    );
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <section class="products">
    <header class="products__header">
      <h1 class="products__title">Productos</h1>
      <BaseButton to="/admin/productos/nuevo" size="sm">Crear producto</BaseButton>
    </header>

    <form class="products__filters" role="search" @submit.prevent="onSearch">
      <label class="rt-visually-hidden" for="buscar-producto">Buscar producto</label>
      <input
        id="buscar-producto"
        v-model="search"
        class="rt-control products__search"
        type="search"
        placeholder="Buscar por nombre…"
      />

      <label class="rt-visually-hidden" for="filtro-estado">Estado</label>
      <select id="filtro-estado" v-model="estado" class="rt-control products__select">
        <option v-for="value in PRODUCT_STATES" :key="value" :value="value">
          {{ STATE_LABELS[value] }}
        </option>
      </select>

      <BaseButton type="submit" size="sm" variant="secondary">Buscar</BaseButton>
    </form>

    <p v-if="loading" class="products__loading"><BaseSpinner label="Cargando productos…" /></p>

    <div v-else-if="error !== null" class="products__error" role="alert">
      <p>{{ error.message }}</p>
      <BaseButton size="sm" variant="secondary" @click="reload">Reintentar</BaseButton>
    </div>

    <EmptyState
      v-else-if="rows.length === 0"
      :title="hasFilters ? 'Ningún producto coincide' : 'Todavía no hay productos'"
      :description="
        hasFilters
          ? 'Prueba con otro texto o cambia el filtro de estado.'
          : 'Crea el primero para que aparezca en el catálogo.'
      "
    >
      <BaseButton to="/admin/productos/nuevo" size="sm">Crear producto</BaseButton>
    </EmptyState>

    <template v-else>
      <DataTable
        :columns="COLUMNS"
        :rows="rows"
        :row-key="(row) => row.id"
        caption="Listado de productos del panel"
      >
        <template #cell-image="{ row }">
          <img
            v-if="row.primaryImage !== null"
            class="products__thumb"
            :src="row.primaryImage.thumbUrl"
            :alt="row.primaryImage.alt === '' ? row.name : row.primaryImage.alt"
            width="40"
            height="50"
            loading="lazy"
          />
          <span v-else class="products__thumb products__thumb--empty" aria-hidden="true" />
        </template>

        <template #cell-name="{ row }">
          <RouterLink :to="`/admin/productos/${row.id}`">{{ row.name }}</RouterLink>
        </template>

        <template #cell-category="{ row }">{{ row.category.name }}</template>

        <template #cell-price="{ row }">
          <span class="rt-price">{{ formatCop(row.priceCop) }}</span>
        </template>

        <template #cell-variants="{ row }">{{ row.variantCount }}</template>

        <template #cell-status="{ row }">
          <StatusPill :is-published="row.isPublished" :effective-sold-out="row.effectiveSoldOut" />
        </template>

        <template #cell-updated="{ row }">{{ formatDate(row.updatedAt) }}</template>

        <template #cell-actions="{ row }">
          <div class="products__actions">
            <RouterLink :to="`/admin/productos/${row.id}`">Editar</RouterLink>
            <button type="button" class="products__delete" @click="pendingDelete = row">
              Eliminar
            </button>
          </div>
        </template>
      </DataTable>

      <PaginationNav :page="page" :total-pages="totalPages" @update:page="page = $event" />
    </template>

    <ConfirmDialog
      :open="pendingDelete !== null"
      title="¿Eliminar este producto?"
      :message="
        pendingDelete === null
          ? ''
          : `Se borrarán «${pendingDelete.name}», sus variantes y sus imágenes. No se puede deshacer.`
      "
      confirm-label="Eliminar"
      :busy="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </section>
</template>

<style scoped>
.products__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--rt-space-4);
  margin-bottom: var(--rt-space-5);
}

.products__title {
  font-size: var(--rt-text-2xl);
}

.products__filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rt-space-3);
  margin-bottom: var(--rt-space-4);
}

.products__search {
  flex: 1 1 260px;
  width: auto;
  padding-block: var(--rt-space-2);
}

.products__select {
  width: auto;
  padding-block: var(--rt-space-2);
}

.products__loading,
.products__error {
  display: flex;
  align-items: center;
  gap: var(--rt-space-3);
  padding: var(--rt-space-5);
}

.products__error {
  border: 1px solid var(--rt-color-danger);
  border-radius: var(--rt-radius-md);
  color: var(--rt-color-danger);
  background: var(--rt-white);
}

.products__thumb {
  display: block;
  width: 40px;
  height: 50px;
  object-fit: cover;
  border-radius: var(--rt-radius-sm);
  background: var(--rt-surface-soft);
}

.products__actions {
  display: inline-flex;
  gap: var(--rt-space-3);
  justify-content: flex-end;
}

.products__delete {
  border: 0;
  background: transparent;
  color: var(--rt-color-danger);
  text-decoration: underline;
  padding: 0;
  font-size: inherit;
}
</style>
