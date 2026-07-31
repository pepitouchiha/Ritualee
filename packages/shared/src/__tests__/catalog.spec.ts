import { describe, expect, it } from 'vitest';

import { isSizeAllowedForCategory } from '../catalog.js';
import type { CategorySizeGroup, SizeGroup } from '../catalog.js';

/**
 * Tabla de verdad completa de la regla D9:
 * 3 grupos de talla x 2 grupos de categoria = 6 casos.
 */
const TRUTH_TABLE: ReadonlyArray<{
  sizeGroup: SizeGroup;
  categoryGroup: CategorySizeGroup;
  expected: boolean;
  why: string;
}> = [
  { sizeGroup: 'ropa', categoryGroup: 'ropa', expected: true, why: 'mismo grupo' },
  {
    sizeGroup: 'ropa',
    categoryGroup: 'calzado',
    expected: false,
    why: 'una talla M no es calzado',
  },
  {
    sizeGroup: 'calzado',
    categoryGroup: 'ropa',
    expected: false,
    why: 'una talla 37 no es de ropa',
  },
  { sizeGroup: 'calzado', categoryGroup: 'calzado', expected: true, why: 'mismo grupo' },
  { sizeGroup: 'unica', categoryGroup: 'ropa', expected: true, why: 'unica es transversal' },
  { sizeGroup: 'unica', categoryGroup: 'calzado', expected: true, why: 'unica es transversal' },
];

describe('isSizeAllowedForCategory (D9)', () => {
  it('cubre los 6 casos de la tabla de verdad', () => {
    expect(TRUTH_TABLE).toHaveLength(6);
  });

  it.each(TRUTH_TABLE)(
    'talla "$sizeGroup" en categoria "$categoryGroup" -> $expected ($why)',
    ({ sizeGroup, categoryGroup, expected }) => {
      expect(isSizeAllowedForCategory(sizeGroup, categoryGroup)).toBe(expected);
    },
  );

  it("'unica' es valida en cualquier categoria", () => {
    const categories: CategorySizeGroup[] = ['ropa', 'calzado'];
    for (const categoryGroup of categories) {
      expect(isSizeAllowedForCategory('unica', categoryGroup)).toBe(true);
    }
  });

  it('no depende del orden de los argumentos: no es simetrica', () => {
    expect(isSizeAllowedForCategory('unica', 'ropa')).toBe(true);
    // 'unica' no es un grupo de categoria valido, por eso `CategorySizeGroup`
    // lo excluye a nivel de tipos y no existe el caso inverso.
    expect(isSizeAllowedForCategory('ropa', 'ropa')).toBe(true);
  });
});
