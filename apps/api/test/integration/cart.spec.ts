import type { CartValidateResponse } from '@ritualee/shared';
import request from 'supertest';
import { expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { pool } from '../../src/db/pool.js';
import { makeCategory, makeImage, makeProduct, makeVariant } from '../factories.js';
import { describeIfDb } from '../helpers/db.js';

const describeDb = await describeIfDb();
const app = createApp();

const ID_INEXISTENTE = '00000000-0000-4000-8000-000000000000';

async function countRows(): Promise<Record<string, number>> {
  const tables = ['products', 'product_variants', 'product_images', 'categories'] as const;
  const counts: Record<string, number> = {};
  for (const table of tables) {
    const result = await pool.query<{ total: string }>(`SELECT count(*) AS total FROM ${table}`);
    counts[table] = Number.parseInt(result.rows[0]?.total ?? '0', 10);
  }
  return counts;
}

describeDb('POST /api/v1/cart/validate', () => {
  it('devuelve los items en el mismo orden y con el precio actual', async () => {
    const category = await makeCategory();

    const vigente = await makeProduct({
      categoryId: category.id,
      isPublished: true,
      priceCop: 199000,
    });
    const variante = await makeVariant({ productId: vigente.id });
    await makeImage({ productId: vigente.id });

    const despublicado = await makeProduct({ categoryId: category.id, isPublished: false });
    const varianteDespublicada = await makeVariant({ productId: despublicado.id });

    const response = await request(app)
      .post('/api/v1/cart/validate')
      .send({
        items: [
          { productId: vigente.id, variantId: variante.id, qty: 2 },
          { productId: ID_INEXISTENTE, variantId: ID_INEXISTENTE, qty: 1 },
          { productId: despublicado.id, variantId: varianteDespublicada.id, qty: 1 },
        ],
      });

    expect(response.status).toBe(200);
    const body = response.body as CartValidateResponse;
    expect(body.items).toHaveLength(3);

    expect(body.items[0]).toMatchObject({
      variantId: variante.id,
      exists: true,
      available: true,
      currentPriceCop: 199000,
    });
    expect(body.items[0]?.imageUrl).toContain('http://localhost:3000/uploads/');

    expect(body.items[1]).toMatchObject({
      variantId: ID_INEXISTENTE,
      exists: false,
      available: false,
      productName: null,
      currentPriceCop: null,
    });

    expect(body.items[2]).toMatchObject({ exists: false, available: false });
  });

  it('marca available=false cuando la variante o el producto estan agotados', async () => {
    const category = await makeCategory();

    const conVarianteAgotada = await makeProduct({ categoryId: category.id, isPublished: true });
    const agotada = await makeVariant({ productId: conVarianteAgotada.id, isSoldOut: true });

    const productoAgotado = await makeProduct({
      categoryId: category.id,
      isPublished: true,
      isSoldOut: true,
    });
    const libre = await makeVariant({ productId: productoAgotado.id });

    const response = await request(app)
      .post('/api/v1/cart/validate')
      .send({
        items: [
          { productId: conVarianteAgotada.id, variantId: agotada.id, qty: 1 },
          { productId: productoAgotado.id, variantId: libre.id, qty: 1 },
        ],
      });

    const body = response.body as CartValidateResponse;
    expect(body.items[0]).toMatchObject({ exists: true, available: false });
    expect(body.items[1]).toMatchObject({ exists: true, available: false });
  });

  it('un variantId que pertenece a otro producto se reporta como inexistente', async () => {
    const productoA = await makeProduct({ isPublished: true });
    const productoB = await makeProduct({ isPublished: true });
    const varianteDeB = await makeVariant({ productId: productoB.id });

    const response = await request(app)
      .post('/api/v1/cart/validate')
      .send({ items: [{ productId: productoA.id, variantId: varianteDeB.id, qty: 1 }] });

    expect((response.body as CartValidateResponse).items[0]?.exists).toBe(false);
  });

  it('no escribe absolutamente nada en la base de datos (D2)', async () => {
    const product = await makeProduct({ isPublished: true });
    const variant = await makeVariant({ productId: product.id });

    const before = await countRows();
    await request(app)
      .post('/api/v1/cart/validate')
      .send({ items: [{ productId: product.id, variantId: variant.id, qty: 3 }] });
    const after = await countRows();

    expect(after).toEqual(before);
  });

  it('valida el body y responde 400 con details', async () => {
    const vacio = await request(app).post('/api/v1/cart/validate').send({ items: [] });
    expect(vacio.status).toBe(400);
    expect(vacio.body.error.code).toBe('VALIDATION_ERROR');

    const malFormado = await request(app)
      .post('/api/v1/cart/validate')
      .send({ items: [{ productId: 'no-es-uuid', variantId: ID_INEXISTENTE, qty: 0 }] });
    expect(malFormado.status).toBe(400);
    expect(malFormado.body.error.details.length).toBeGreaterThan(0);
  });
});
