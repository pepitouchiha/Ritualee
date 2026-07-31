import { describe, expect, it } from 'vitest';

import { isValidSlug, slugify } from '../../src/lib/slug.js';

describe('slugify', () => {
  it.each([
    ['Bata Satín Aurora', 'bata-satin-aurora'],
    ['Pijamas', 'pijamas'],
    ['Sets de descanso', 'sets-de-descanso'],
    ['Batas/Robes', 'batas-robes'],
    ['Ritualeé', 'ritualee'],
    ['  espacios   raros  ', 'espacios-raros'],
    ['Ñandú con Ácentos', 'nandu-con-acentos'],
    ['MAYÚSCULAS', 'mayusculas'],
    ['guiones---repetidos', 'guiones-repetidos'],
    ['Talla 37 / 38', 'talla-37-38'],
  ])('slugify(%j) === %j', (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it('produce siempre un slug que cumple el CHECK de la base de datos', () => {
    const entradas = ['Bata Satín Aurora', 'Sets de descanso', 'Pantuflas Nube 37'];
    for (const entrada of entradas) {
      expect(isValidSlug(slugify(entrada))).toBe(true);
    }
  });

  it('rechaza slugs invalidos', () => {
    expect(isValidSlug('Con Mayusculas')).toBe(false);
    expect(isValidSlug('-empieza-con-guion')).toBe(false);
    expect(isValidSlug('termina-con-guion-')).toBe(false);
    expect(isValidSlug('doble--guion')).toBe(false);
    expect(isValidSlug('')).toBe(false);
    expect(isValidSlug('acentúado')).toBe(false);
  });
});
