import type { CategorySizeGroup, SizeDto, SizeGroup } from '@ritualee/shared';
import { isSizeAllowedForCategory } from '@ritualee/shared';

/** Etiquetas de los grupos de talla (D9), unicas en toda la UI del panel. */
export const SIZE_GROUP_LABELS: Record<SizeGroup, string> = {
  ropa: 'Ropa',
  calzado: 'Calzado',
  unica: 'Talla única',
};

/** Microcopy del selector de `sizeGroup` de una categoria (FE-14). */
export const CATEGORY_SIZE_GROUP_OPTIONS: ReadonlyArray<{
  value: CategorySizeGroup;
  label: string;
}> = [
  { value: 'ropa', label: 'Ropa (S, M, L, XL)' },
  { value: 'calzado', label: 'Calzado (35 a 40)' },
];

/** Orden estable de los bloques: primero ropa/calzado, la única al final. */
const GROUP_ORDER: readonly SizeGroup[] = ['ropa', 'calzado', 'unica'];

export interface SizeGroupBucket {
  group: SizeGroup;
  label: string;
  sizes: SizeDto[];
}

/** Agrupa para pintar `<optgroup>` o bloques, ordenando por `position`. */
export function groupSizes(sizes: readonly SizeDto[]): SizeGroupBucket[] {
  return GROUP_ORDER.map((group) => ({
    group,
    label: SIZE_GROUP_LABELS[group],
    sizes: sizes
      .filter((size) => size.sizeGroup === group)
      .sort((a, b) => a.position - b.position || a.code.localeCompare(b.code)),
  })).filter((bucket) => bucket.sizes.length > 0);
}

/**
 * Red de seguridad en cliente (D9): aunque el backend ya filtra con
 * `?forCategory=`, se vuelve a comprobar con `isSizeAllowedForCategory()` de
 * `@ritualee/shared`. La condicion NO se reimplementa aqui.
 */
export function filterSizesForCategory(
  sizes: readonly SizeDto[],
  categoryGroup: CategorySizeGroup | null,
): SizeDto[] {
  if (categoryGroup === null) return [...sizes];
  return sizes.filter((size) => isSizeAllowedForCategory(size.sizeGroup, categoryGroup));
}
