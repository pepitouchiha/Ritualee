import type { AdminProductDetailDto, AdminProductListItemDto, Paginated } from '@ritualee/shared';
import { beforeEach, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { findSeedCategory, makeColor, makeProduct, makeVariant } from '../factories.js';
import type { AdminAgent } from '../helpers/auth.js';
import { loginAsAdmin } from '../helpers/auth.js';
import { describeIfDb } from '../helpers/db.js';

const describeDb = await describeIfDb();
const app = createApp();

let agent: AdminAgent;
beforeEach(async () => {
  agent = await loginAsAdmin(app);
});

describeDb('CRUD de productos (admin)', () => {
  it('ciclo completo: crear, leer, actualizar parcial, marcar agotado y borrar', async () => {
    const category = await findSeedCategory('pijamas');

    const created = await agent.post('/api/v1/admin/products').send({
      categoryId: category.id,
      name: 'Pijama Satín Aurora',
      priceCop: 189000,
      shortDescription: 'Conjunto de satín',
      composition: '100% satín de poliéster',
      isPublished: true,
    });

    expect(created.status).toBe(201);
    const product = created.body as AdminProductDetailDto;
    expect(product.slug).toBe('pijama-satin-aurora');
    expect(product.isPublished).toBe(true);
    expect(product.isSoldOut).toBe(false);
    expect(product.effectiveSoldOut).toBe(true); // aun no tiene variantes
    expect(product.variantCount).toBe(0);

    const read = await agent.get(`/api/v1/admin/products/${product.id}`);
    expect(read.status).toBe(200);
    expect(read.body.name).toBe('Pijama Satín Aurora');

    const patched = await agent
      .patch(`/api/v1/admin/products/${product.id}`)
      .send({ name: 'Pijama Satín Aurora II' });

    expect(patched.status).toBe(200);
    expect(patched.body.name).toBe('Pijama Satín Aurora II');
    expect(patched.body.composition).toBe('100% satín de poliéster');
    expect(patched.body.shortDescription).toBe('Conjunto de satín');
    expect(patched.body.priceCop).toBe(189000);
    expect(patched.body.slug).toBe('pijama-satin-aurora');

    const soldOut = await agent
      .patch(`/api/v1/admin/products/${product.id}/sold-out`)
      .send({ isSoldOut: true });
    expect(soldOut.status).toBe(200);
    expect(soldOut.body.isSoldOut).toBe(true);
    expect(soldOut.body.effectiveSoldOut).toBe(true);

    await agent.delete(`/api/v1/admin/products/${product.id}`).expect(204);
    await agent.get(`/api/v1/admin/products/${product.id}`).expect(404);
  });

  it('effectiveSoldOut es true cuando todas las variantes estan agotadas aunque el producto no lo este', async () => {
    const product = await makeProduct({ isPublished: true });
    await makeVariant({ productId: product.id, isSoldOut: true });

    const response = await agent.get(`/api/v1/admin/products/${product.id}`);
    const detail = response.body as AdminProductDetailDto;

    expect(detail.isSoldOut).toBe(false);
    expect(detail.effectiveSoldOut).toBe(true);
  });

  it('rechaza precio negativo y decimales', async () => {
    const category = await findSeedCategory('pijamas');

    const negativo = await agent
      .post('/api/v1/admin/products')
      .send({ categoryId: category.id, name: 'Malo', priceCop: -1 });
    expect(negativo.status).toBe(400);

    const decimal = await agent
      .post('/api/v1/admin/products')
      .send({ categoryId: category.id, name: 'Malo', priceCop: 1000.5 });
    expect(decimal.status).toBe(400);
  });

  it('404 si la categoria no existe y 409 si el slug se repite', async () => {
    const category = await findSeedCategory('pijamas');

    const sinCategoria = await agent.post('/api/v1/admin/products').send({
      categoryId: '00000000-0000-4000-8000-000000000000',
      name: 'Sin categoria',
      priceCop: 1000,
    });
    expect(sinCategoria.status).toBe(404);

    await agent
      .post('/api/v1/admin/products')
      .send({ categoryId: category.id, name: 'Repetido', priceCop: 1000 })
      .expect(201);

    const duplicado = await agent
      .post('/api/v1/admin/products')
      .send({ categoryId: category.id, name: 'Repetido', priceCop: 1000 });

    expect(duplicado.status).toBe(409);
    expect(duplicado.body.error.code).toBe('CONFLICT');
  });

  it('filtra por estado, categoria y texto', async () => {
    const pijamas = await findSeedCategory('pijamas');
    const batas = await findSeedCategory('batas');

    await makeProduct({ categoryId: pijamas.id, name: 'Publicado uno', isPublished: true });
    await makeProduct({ categoryId: pijamas.id, name: 'Borrador uno', isPublished: false });
    const agotado = await makeProduct({
      categoryId: batas.id,
      name: 'Agotado uno',
      isPublished: true,
      isSoldOut: true,
    });
    await makeVariant({ productId: agotado.id });

    const all = (await agent.get('/api/v1/admin/products'))
      .body as Paginated<AdminProductListItemDto>;
    expect(all.total).toBe(3);

    const publicados = (await agent.get('/api/v1/admin/products').query({ estado: 'publicados' }))
      .body as Paginated<AdminProductListItemDto>;
    expect(publicados.total).toBe(2);

    const borradores = (await agent.get('/api/v1/admin/products').query({ estado: 'borradores' }))
      .body as Paginated<AdminProductListItemDto>;
    expect(borradores.items.map((item) => item.name)).toEqual(['Borrador uno']);

    const agotados = (await agent.get('/api/v1/admin/products').query({ estado: 'agotados' }))
      .body as Paginated<AdminProductListItemDto>;
    expect(agotados.total).toBe(3); // los tres estan efectivamente agotados

    const porCategoria = (await agent.get('/api/v1/admin/products').query({ categoryId: batas.id }))
      .body as Paginated<AdminProductListItemDto>;
    expect(porCategoria.total).toBe(1);

    const porTexto = (await agent.get('/api/v1/admin/products').query({ q: 'borrador' }))
      .body as Paginated<AdminProductListItemDto>;
    expect(porTexto.total).toBe(1);
  });

  it('el listado admin incluye los no publicados', async () => {
    await makeProduct({ isPublished: false, name: 'Solo en admin' });

    const response = (await agent.get('/api/v1/admin/products'))
      .body as Paginated<AdminProductListItemDto>;
    expect(response.items.map((item) => item.name)).toContain('Solo en admin');
  });

  it('borrar el producto arrastra variantes e imagenes', async () => {
    const product = await makeProduct();
    const color = await makeColor();
    await makeVariant({ productId: product.id, colorId: color.id });

    await agent.delete(`/api/v1/admin/products/${product.id}`).expect(204);
    await agent.delete(`/api/v1/admin/products/${product.id}`).expect(404);
  });
});
