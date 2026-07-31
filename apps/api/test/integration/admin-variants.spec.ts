import type { Paginated, ProductListItemDto, ProductVariantDto } from '@ritualee/shared';
import request from 'supertest';
import { beforeEach, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { findSeedCategory, findSeedSize, makeColor, makeProduct } from '../factories.js';
import type { AdminAgent } from '../helpers/auth.js';
import { loginAsAdmin } from '../helpers/auth.js';
import { describeIfDb } from '../helpers/db.js';

const describeDb = await describeIfDb();
const app = createApp();

let agent: AdminAgent;
beforeEach(async () => {
  agent = await loginAsAdmin(app);
});

describeDb('CRUD de variantes (admin)', () => {
  it('crea dos variantes distintas y rechaza la combinacion duplicada con 409', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: category.id, isPublished: true });
    const s = await findSeedSize('S');
    const m = await findSeedSize('M');
    const color = await makeColor({ name: 'Rosa palo test' });

    const primera = await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: s.id, colorId: color.id });

    expect(primera.status).toBe(201);
    const variant = primera.body as ProductVariantDto;
    expect(variant.size.code).toBe('S');
    expect(variant.color.name).toBe('Rosa palo test');
    expect(variant.isSoldOut).toBe(false);

    await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: m.id, colorId: color.id })
      .expect(201);

    const duplicada = await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: s.id, colorId: color.id });

    expect(duplicada.status).toBe(409);
    expect(duplicada.body.error.code).toBe('CONFLICT');
    expect(duplicada.body.error.message).toBe('Ya existe una variante con esa talla y color');
  });

  it('marcar una variante agotada no saca el producto del catalogo si queda otra', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: category.id, isPublished: true });
    const s = await findSeedSize('S');
    const m = await findSeedSize('M');
    const color = await makeColor();

    const primera = await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: s.id, colorId: color.id });
    await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: m.id, colorId: color.id });

    const soldOut = await agent
      .patch(`/api/v1/admin/variants/${primera.body.id}/sold-out`)
      .send({ isSoldOut: true });

    expect(soldOut.status).toBe(200);
    expect(soldOut.body.isSoldOut).toBe(true);

    const publico = await request(app).get('/api/v1/products').query({ soloDisponibles: true });
    const body = publico.body as Paginated<ProductListItemDto>;
    expect(body.total).toBe(1);
    expect(body.items[0]?.isSoldOut).toBe(false);
  });

  it('actualiza y borra una variante', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: category.id });
    const s = await findSeedSize('S');
    const l = await findSeedSize('L');
    const color = await makeColor();

    const created = await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: s.id, colorId: color.id, sku: 'SKU-1' });

    const patched = await agent
      .patch(`/api/v1/admin/variants/${created.body.id}`)
      .send({ sizeId: l.id, sku: null });

    expect(patched.status).toBe(200);
    expect(patched.body.size.code).toBe('L');
    expect(patched.body.sku).toBeNull();

    await agent.delete(`/api/v1/admin/variants/${created.body.id}`).expect(204);
    await agent.delete(`/api/v1/admin/variants/${created.body.id}`).expect(404);
  });

  it('404 con producto, talla o color inexistentes', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: category.id });
    const s = await findSeedSize('S');
    const color = await makeColor();
    const inexistente = '00000000-0000-4000-8000-000000000000';

    await agent
      .post(`/api/v1/admin/products/${inexistente}/variants`)
      .send({ sizeId: s.id, colorId: color.id })
      .expect(404);

    await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: inexistente, colorId: color.id })
      .expect(404);

    await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: s.id, colorId: inexistente })
      .expect(404);
  });
});
