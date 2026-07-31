<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ page: number; totalPages: number }>();
const emit = defineEmits<{ 'update:page': [value: number] }>();

/** Ventana de como mucho 5 paginas alrededor de la actual. */
const pages = computed(() => {
  const total = props.totalPages;
  const current = props.page;
  const start = Math.max(1, Math.min(current - 2, total - 4));
  const end = Math.min(total, Math.max(current + 2, 5));

  const result: number[] = [];
  for (let page = Math.max(1, start); page <= end; page += 1) {
    result.push(page);
  }
  return result;
});

function go(page: number): void {
  if (page < 1 || page > props.totalPages || page === props.page) return;
  emit('update:page', page);
}
</script>

<template>
  <nav v-if="totalPages > 1" class="pagination" aria-label="Paginación de resultados">
    <button type="button" class="pagination__step" :disabled="page <= 1" @click="go(page - 1)">
      <span aria-hidden="true">←</span>
      <span class="rt-visually-hidden">Página anterior</span>
    </button>

    <ul class="pagination__list">
      <li v-for="candidate in pages" :key="candidate">
        <button
          type="button"
          class="pagination__page"
          :aria-current="candidate === page ? 'page' : undefined"
          @click="go(candidate)"
        >
          {{ candidate }}
        </button>
      </li>
    </ul>

    <button
      type="button"
      class="pagination__step"
      :disabled="page >= totalPages"
      @click="go(page + 1)"
    >
      <span aria-hidden="true">→</span>
      <span class="rt-visually-hidden">Página siguiente</span>
    </button>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--rt-space-3);
  margin-top: var(--rt-space-8);
}

.pagination__list {
  display: flex;
  gap: var(--rt-space-1);
}

.pagination__page,
.pagination__step {
  min-width: 40px;
  padding: var(--rt-space-2) var(--rt-space-3);
  border: 1px solid var(--rt-border);
  border-radius: var(--rt-radius-pill);
  background: var(--rt-white);
  color: var(--rt-color-text);
  font-size: var(--rt-text-sm);
}

.pagination__page:hover:not(:disabled),
.pagination__step:hover:not(:disabled) {
  background: var(--rt-surface-soft);
}

.pagination__page[aria-current='page'] {
  background: var(--rt-color-primary);
  border-color: var(--rt-color-primary);
  color: var(--rt-color-text-on-primary);
}

.pagination__step:disabled {
  opacity: 0.4;
}
</style>
