import { describe, expect, it } from 'vitest';

import { mapCategory } from '../../src/modules/catalog/catalog.mapper.js';
import type { CategoryRow } from '../../src/modules/catalog/catalog.repository.js';

const row: CategoryRow = {
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'pantuflas',
  name: 'Pantuflas',
  description: null,
  size_group: 'calzado',
  position: 2,
  is_active: true,
  product_count: '7', // `count(*)` llega como string desde pg
};

describe('mapCategory', () => {
  it('convierte snake_case a camelCase y el conteo a numero', () => {
    expect(mapCategory(row)).toEqual({
      id: row.id,
      slug: 'pantuflas',
      name: 'Pantuflas',
      description: null,
      sizeGroup: 'calzado',
      position: 2,
      isActive: true,
      productCount: 7,
    });
  });

  it('expone isActive para que el panel distinga las inactivas', () => {
    expect(mapCategory({ ...row, is_active: false }).isActive).toBe(false);
  });

  it('no filtra columnas internas de la fila', () => {
    expect(Object.keys(mapCategory(row)).sort()).toEqual([
      'description',
      'id',
      'isActive',
      'name',
      'position',
      'productCount',
      'sizeGroup',
      'slug',
    ]);
  });
});
