import type { CategoryDto } from '@ritualee/shared';
import { beforeEach, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import {
  findSeedCategory,
  findSeedSize,
  makeColor,
  makeProduct,
  makeVariant,
} from '../factories.js';
import type { AdminAgent } from '../helpers/auth.js';
import { loginAsAdmin } from '../helpers/auth.js';
import { describeIfDb } from '../helpers/db.js';

const describeDb = await describeIfDb();
const app = createApp();

let agent: AdminAgent;
beforeEach(async () => {
  agent = await loginAsAdmin(app);
});

describeDb('CRUD de categorias (admin)', () => {
  it('lista tambien las inactivas, y se distinguen por isActive', async () => {
    const created = await agent
      .post('/api/v1/admin/categories')
      .send({ name: 'Inactiva', sizeGroup: 'ropa', isActive: false })
      .expect(201);

    expect(created.body.isActive).toBe(false);

    const todas = (await agent.get('/api/v1/admin/categories')).body as CategoryDto[];
    const inactiva = todas.find((category) => category.slug === 'inactiva');
    expect(inactiva?.isActive).toBe(false);
    expect(todas.find((category) => category.slug === 'pijamas')?.isActive).toBe(true);

    // Lo que se escribe se puede leer: isActive va y vuelve.
    const reactivada = await agent
      .patch(`/api/v1/admin/categories/${created.body.id}`)
      .send({ isActive: true });
    expect(reactivada.body.isActive).toBe(true);
  });

  it('crea con slug autogenerado y rechaza el duplicado con 409', async () => {
    const created = await agent
      .post('/api/v1/admin/categories')
      .send({ name: 'Sets de Descanso Premium', sizeGroup: 'ropa' });

    expect(created.status).toBe(201);
    expect(created.body.slug).toBe('sets-de-descanso-premium');
    expect(created.body.sizeGroup).toBe('ropa');
    expect(created.body.productCount).toBe(0);

    const duplicada = await agent
      .post('/api/v1/admin/categories')
      .send({ name: 'Sets de Descanso Premium', sizeGroup: 'ropa' });

    expect(duplicada.status).toBe(409);
    expect(duplicada.body.error.code).toBe('CONFLICT');
  });

  it('exige sizeGroup y no admite "unica"', async () => {
    const sinGrupo = await agent.post('/api/v1/admin/categories').send({ name: 'Sin grupo' });
    expect(sinGrupo.status).toBe(400);
    expect(sinGrupo.body.error.code).toBe('VALIDATION_ERROR');

    const conUnica = await agent
      .post('/api/v1/admin/categories')
      .send({ name: 'Con unica', sizeGroup: 'unica' });
    expect(conUnica.status).toBe(400);
  });

  it('PATCH parcial no borra el resto de campos', async () => {
    const created = await agent
      .post('/api/v1/admin/categories')
      .send({ name: 'Con descripcion', sizeGroup: 'ropa', description: 'texto original' });

    const patched = await agent
      .patch(`/api/v1/admin/categories/${created.body.id}`)
      .send({ name: 'Nombre nuevo' });

    expect(patched.status).toBe(200);
    expect(patched.body.name).toBe('Nombre nuevo');
    expect(patched.body.description).toBe('texto original');
    expect(patched.body.slug).toBe('con-descripcion');
  });

  it('borrar una categoria con productos da 409 CATEGORY_NOT_EMPTY; sin productos, 204', async () => {
    const created = await agent
      .post('/api/v1/admin/categories')
      .send({ name: 'Para borrar', sizeGroup: 'ropa' });

    const product = await makeProduct({ categoryId: created.body.id });

    const bloqueado = await agent.delete(`/api/v1/admin/categories/${created.body.id}`);
    expect(bloqueado.status).toBe(409);
    expect(bloqueado.body.error.code).toBe('CATEGORY_NOT_EMPTY');
    expect(bloqueado.body.error.message).toContain('1');

    await agent.delete(`/api/v1/admin/products/${product.id}`).expect(204);
    await agent.delete(`/api/v1/admin/categories/${created.body.id}`).expect(204);
  });

  it('404 con un id inexistente', async () => {
    const response = await agent
      .patch('/api/v1/admin/categories/00000000-0000-4000-8000-000000000000')
      .send({ name: 'Nada' });
    expect(response.status).toBe(404);
  });

  it('cambiar el sizeGroup de pantuflas a ropa con una talla 38 en uso da 409 con details', async () => {
    const pantuflas = await findSeedCategory('pantuflas');
    const talla38 = await findSeedSize('38');
    const color = await makeColor({ name: 'Marfil test', hex: '#f4efe9' });

    const product = await makeProduct({ categoryId: pantuflas.id, isPublished: true });
    const variant = await makeVariant({
      productId: product.id,
      sizeId: talla38.id,
      colorId: color.id,
    });

    const response = await agent
      .patch(`/api/v1/admin/categories/${pantuflas.id}`)
      .send({ sizeGroup: 'ropa' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INCOMPATIBLE_SIZE_GROUP');
    expect(response.body.error.details).toEqual([
      {
        variantId: variant.id,
        sizeCode: '38',
        sizeLabel: 'Talla 38',
        sizeGroup: 'calzado',
        colorName: 'Marfil test',
      },
    ]);

    const sigueIgual = (await agent.get('/api/v1/admin/categories')).body as CategoryDto[];
    expect(sigueIgual.find((c) => c.slug === 'pantuflas')?.sizeGroup).toBe('calzado');
  });

  it('cambiar el sizeGroup cuando todo es talla unica funciona', async () => {
    const pantuflas = await findSeedCategory('pantuflas');
    const unica = await findSeedSize('U');
    const color = await makeColor();

    const product = await makeProduct({ categoryId: pantuflas.id });
    await makeVariant({ productId: product.id, sizeId: unica.id, colorId: color.id });

    const response = await agent
      .patch(`/api/v1/admin/categories/${pantuflas.id}`)
      .send({ sizeGroup: 'ropa' });

    expect(response.status).toBe(200);
    expect(response.body.sizeGroup).toBe('ropa');
  });
});
