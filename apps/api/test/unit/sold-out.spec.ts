import { describe, expect, it } from 'vitest';

import {
  computeEffectiveSoldOut,
  computeVariantAvailable,
} from '../../src/modules/catalog/catalog.mapper.js';

/**
 * Tabla de verdad de la regla D1:
 *   producto_agotado = producto.is_sold_out || no hay variante disponible
 */
describe('computeEffectiveSoldOut (D1)', () => {
  it.each([
    { isSoldOut: false, availableVariantCount: 2, expected: false, caso: 'hay variantes libres' },
    { isSoldOut: false, availableVariantCount: 1, expected: false, caso: 'queda una variante' },
    {
      isSoldOut: false,
      availableVariantCount: 0,
      expected: true,
      caso: 'todas las variantes agotadas',
    },
    {
      isSoldOut: true,
      availableVariantCount: 5,
      expected: true,
      caso: 'interruptor maestro del producto',
    },
    { isSoldOut: true, availableVariantCount: 0, expected: true, caso: 'ambos' },
  ])('is_sold_out=$isSoldOut, disponibles=$availableVariantCount -> $expected ($caso)', (row) => {
    expect(
      computeEffectiveSoldOut({
        isSoldOut: row.isSoldOut,
        availableVariantCount: row.availableVariantCount,
      }),
    ).toBe(row.expected);
  });

  it('un producto sin variantes esta agotado: no hay nada que pedir', () => {
    expect(computeEffectiveSoldOut({ isSoldOut: false, availableVariantCount: 0 })).toBe(true);
  });
});

describe('computeVariantAvailable (D1)', () => {
  it.each([
    { isPublished: true, productSoldOut: false, variantSoldOut: false, expected: true },
    { isPublished: true, productSoldOut: false, variantSoldOut: true, expected: false },
    { isPublished: true, productSoldOut: true, variantSoldOut: false, expected: false },
    { isPublished: true, productSoldOut: true, variantSoldOut: true, expected: false },
    { isPublished: false, productSoldOut: false, variantSoldOut: false, expected: false },
    { isPublished: false, productSoldOut: true, variantSoldOut: true, expected: false },
  ])(
    'publicado=$isPublished producto=$productSoldOut variante=$variantSoldOut -> $expected',
    ({ expected, ...input }) => {
      expect(computeVariantAvailable(input)).toBe(expected);
    },
  );
});
