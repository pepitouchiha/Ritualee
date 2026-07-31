<script setup lang="ts" generic="T">
export interface DataTableColumn {
  key: string;
  label: string;
  align?: 'start' | 'end';
  /** Se oculta por debajo de 900 px para que la tabla quepa en movil. */
  secondary?: boolean;
}

defineProps<{
  columns: DataTableColumn[];
  rows: T[];
  rowKey: (row: T) => string;
  caption: string;
  busy?: boolean;
}>();

defineSlots<{
  [key: `cell-${string}`]: (props: { row: T }) => unknown;
}>();
</script>

<template>
  <div class="table-wrap">
    <table class="table" :aria-busy="busy ? 'true' : undefined">
      <caption class="rt-visually-hidden">
        {{
          caption
        }}
      </caption>
      <thead>
        <tr>
          <th
            v-for="column in columns"
            :key="column.key"
            scope="col"
            :class="[
              column.align === 'end' ? 'table__cell--end' : '',
              column.secondary === true ? 'table__cell--secondary' : '',
            ]"
          >
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="rowKey(row)">
          <td
            v-for="column in columns"
            :key="column.key"
            :class="[
              column.align === 'end' ? 'table__cell--end' : '',
              column.secondary === true ? 'table__cell--secondary' : '',
            ]"
          >
            <slot :name="`cell-${column.key}`" :row="row" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--rt-border-subtle);
  border-radius: var(--rt-radius-md);
  background: var(--rt-white);
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--rt-text-sm);
}

.table th,
.table td {
  padding: var(--rt-space-3);
  text-align: start;
  vertical-align: middle;
  border-bottom: 1px solid var(--rt-border-subtle);
}

.table th {
  font-weight: 400;
  letter-spacing: var(--rt-tracking-wide);
  color: var(--rt-color-text-muted);
  background: var(--rt-surface-muted);
  white-space: nowrap;
}

.table tbody tr:last-child td {
  border-bottom: 0;
}

.table tbody tr:hover {
  background: var(--rt-surface-muted);
}

.table__cell--end {
  text-align: end;
}

@media (max-width: 899px) {
  .table__cell--secondary {
    display: none;
  }
}
</style>
