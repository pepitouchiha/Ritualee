import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { ZodError } from 'zod';

import { toAppError } from '../../src/http/error-handler.js';
import { AppError } from '../../src/lib/errors.js';
import { isPgError, translatePgError } from '../../src/lib/pg-errors.js';

describe('translatePgError', () => {
  it('23505 (unique) -> 409 CONFLICT', () => {
    const error = translatePgError({ code: '23505', constraint: 'products_slug_key' });
    expect(error?.code).toBe('CONFLICT');
    expect(error?.status).toBe(409);
    expect(error?.message).toMatch(/slug/i);
  });

  it('23505 de la combinacion talla+color explica el conflicto real', () => {
    const error = translatePgError({
      code: '23505',
      constraint: 'product_variants_product_id_size_id_color_id_key',
    });
    expect(error?.code).toBe('CONFLICT');
    expect(error?.message).toBe('Ya existe una variante con esa talla y color');
  });

  it('23503 sobre products_category_id_fkey -> 409 CATEGORY_NOT_EMPTY', () => {
    const error = translatePgError({ code: '23503', constraint: 'products_category_id_fkey' });
    expect(error?.code).toBe('CATEGORY_NOT_EMPTY');
    expect(error?.status).toBe(409);
  });

  it('23503 sobre talla o color en uso -> 409 CONFLICT', () => {
    expect(
      translatePgError({ code: '23503', constraint: 'product_variants_size_id_fkey' })?.code,
    ).toBe('CONFLICT');
    expect(
      translatePgError({ code: '23503', constraint: 'product_variants_color_id_fkey' })?.code,
    ).toBe('CONFLICT');
  });

  it('23503 desconocida -> 404 (el recurso relacionado no existe)', () => {
    const error = translatePgError({ code: '23503', constraint: 'otra_fkey' });
    expect(error?.code).toBe('NOT_FOUND');
    expect(error?.status).toBe(404);
  });

  it('23514 del trigger de grupo de talla -> 409 INCOMPATIBLE_SIZE_GROUP', () => {
    const error = translatePgError({
      code: '23514',
      message: 'Talla incompatible con el grupo de la categoria (2 variantes)',
    });
    expect(error?.code).toBe('INCOMPATIBLE_SIZE_GROUP');
    expect(error?.status).toBe(409);
  });

  it('23514 de cualquier otro CHECK -> 400 VALIDATION_ERROR', () => {
    const error = translatePgError({
      code: '23514',
      constraint: 'products_price_cop_check',
      message: 'new row violates check constraint "products_price_cop_check"',
    });
    expect(error?.code).toBe('VALIDATION_ERROR');
    expect(error?.status).toBe(400);
  });

  it('22P02 (uuid mal formado) -> 400 VALIDATION_ERROR', () => {
    expect(translatePgError({ code: '22P02' })?.code).toBe('VALIDATION_ERROR');
  });

  it('un codigo desconocido no se traduce (acabara en 500 generico)', () => {
    expect(translatePgError({ code: '99999' })).toBeNull();
  });
});

describe('isPgError', () => {
  it('reconoce solo objetos con `code` de tipo string', () => {
    expect(isPgError({ code: '23505' })).toBe(true);
    expect(isPgError({ code: 23505 })).toBe(false);
    expect(isPgError(new Error('boom'))).toBe(false);
    expect(isPgError(null)).toBe(false);
  });
});

describe('toAppError', () => {
  it('deja pasar un AppError sin tocarlo', () => {
    const original = new AppError('NOT_FOUND', 404, 'nada por aqui');
    expect(toAppError(original)).toBe(original);
  });

  it('convierte un ZodError en 400 con details', () => {
    const schema = z.object({ priceCop: z.number().int().min(0) });
    const parsed = schema.safeParse({ priceCop: -1 });
    expect(parsed.success).toBe(false);

    const error = toAppError((parsed as { error: ZodError }).error);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.status).toBe(400);
    expect(error.details?.[0]).toMatchObject({ path: 'priceCop' });
  });

  it('convierte un error de Postgres usando el mapa unico', () => {
    const error = toAppError({ code: '23505', constraint: 'categories_slug_key' });
    expect(error.code).toBe('CONFLICT');
  });

  it('cualquier otra cosa es un 500 con mensaje generico (no filtra internos)', () => {
    const error = toAppError(new Error('SELECT * FROM admin_users; -- detalle interno'));
    expect(error.status).toBe(500);
    expect(error.code).toBe('INTERNAL_ERROR');
    expect(error.message).toBe('Ocurrio un error inesperado');
  });
});
