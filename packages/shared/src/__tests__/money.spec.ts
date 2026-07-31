import { describe, expect, it } from 'vitest';

import { formatCop } from '../money.js';

describe('formatCop', () => {
  // Los 5 casos exactos exigidos por el plan (FE-8).
  it.each([
    [0, '$0'],
    [89_000, '$89.000'],
    [189_000, '$189.000'],
    [1_250_000, '$1.250.000'],
    [1_000, '$1.000'],
  ])('formatCop(%i) === %s', (input, expected) => {
    expect(formatCop(input)).toBe(expected);
  });

  it('no agrupa por debajo de mil', () => {
    expect(formatCop(1)).toBe('$1');
    expect(formatCop(12)).toBe('$12');
    expect(formatCop(999)).toBe('$999');
  });

  it('agrupa en el borde exacto de cada millar', () => {
    expect(formatCop(999_999)).toBe('$999.999');
    expect(formatCop(1_000_000)).toBe('$1.000.000');
    expect(formatCop(1_000_000_000)).toBe('$1.000.000.000');
  });

  it('antepone el signo a los negativos', () => {
    expect(formatCop(-1)).toBe('-$1');
    expect(formatCop(-189_000)).toBe('-$189.000');
  });

  it('redondea los decimales al entero mas cercano (D4: COP sin decimales)', () => {
    expect(formatCop(1000.4)).toBe('$1.000');
    expect(formatCop(1000.5)).toBe('$1.001');
    expect(formatCop(-1000.6)).toBe('-$1.001');
  });

  it('trata el cero negativo como cero', () => {
    expect(formatCop(-0)).toBe('$0');
  });

  it('no usa separadores de Intl (ni espacios duros ni comas)', () => {
    const formatted = formatCop(1_250_000);
    expect(formatted).not.toContain(' '); // espacio duro de es-CO en ICU
    expect(formatted).not.toContain(',');
    expect(formatted).not.toContain(' ');
  });
});
