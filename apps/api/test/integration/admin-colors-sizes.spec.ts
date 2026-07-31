import type { ColorDto, SizeDto } from '@ritualee/shared';
import { beforeEach, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { loginRateLimit } from '../../src/modules/auth/auth.routes.js';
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
  loginRateLimit.reset();
  agent = await loginAsAdmin(app);
});

describeDb('CRUD de colores (admin)', () => {
  it('crea, edita y lista con el hex normalizado', async () => {
    const created = await agent
      .post('/api/v1/admin/colors')
      .send({ name: 'Verde Salvia', hex: '#A8C3A0', position: 3 });

    expect(created.status).toBe(201);
    const color = created.body as ColorDto;
    expect(color.slug).toBe('verde-salvia');
    expect(color.hex).toBe('#a8c3a0');
    expect(color.hexSecondary).toBeNull();

    const patched = await agent
      .patch(`/api/v1/admin/colors/${color.id}`)
      .send({ hexSecondary: '#C9BFA9' });

    expect(patched.status).toBe(200);
    expect(patched.body.hexSecondary).toBe('#c9bfa9');
    expect(patched.body.name).toBe('Verde Salvia');

    const list = (await agent.get('/api/v1/admin/colors')).body as ColorDto[];
    expect(list.some((item) => item.slug === 'verde-salvia')).toBe(true);
  });

  it('rechaza un hex invalido con 400 VALIDATION_ERROR', async () => {
    const response = await agent
      .post('/api/v1/admin/colors')
      .send({ name: 'Invalido', hex: 'rosita' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].path).toBe('hex');
  });

  it('borrar un color usado por una variante da 409', async () => {
    const category = await findSeedCategory('pijamas');
    const size = await findSeedSize('M');
    const color = await makeColor({ name: 'En uso' });
    const product = await makeProduct({ categoryId: category.id });
    await makeVariant({ productId: product.id, sizeId: size.id, colorId: color.id });

    const bloqueado = await agent.delete(`/api/v1/admin/colors/${color.id}`);
    expect(bloqueado.status).toBe(409);
    expect(bloqueado.body.error.code).toBe('CONFLICT');
    expect(bloqueado.body.error.message).toBe('Hay productos usando este color');
  });

  it('borra un color libre', async () => {
    const color = await makeColor();
    await agent.delete(`/api/v1/admin/colors/${color.id}`).expect(204);
    await agent.delete(`/api/v1/admin/colors/${color.id}`).expect(404);
  });
});

describeDb('CRUD de tallas (admin)', () => {
  it('el seed tiene exactamente 11 tallas con sus grupos', async () => {
    const sizes = (await agent.get('/api/v1/admin/sizes')).body as SizeDto[];
    expect(sizes).toHaveLength(11);

    expect(sizes.filter((size) => size.sizeGroup === 'ropa')).toHaveLength(4);
    expect(sizes.filter((size) => size.sizeGroup === 'calzado')).toHaveLength(6);
    expect(sizes.filter((size) => size.sizeGroup === 'unica')).toHaveLength(1);
  });

  it('crear una talla sin sizeGroup da 400', async () => {
    const response = await agent
      .post('/api/v1/admin/sizes')
      .send({ code: 'XXL', label: 'Talla XXL' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('crea, edita y borra una talla', async () => {
    const created = await agent
      .post('/api/v1/admin/sizes')
      .send({ code: '35-36', label: 'Tallas 35-36', sizeGroup: 'calzado', position: 30 });

    expect(created.status).toBe(201);
    expect(created.body.sizeGroup).toBe('calzado');

    const patched = await agent
      .patch(`/api/v1/admin/sizes/${created.body.id}`)
      .send({ label: 'Tallas 35 y 36' });
    expect(patched.body.label).toBe('Tallas 35 y 36');

    await agent.delete(`/api/v1/admin/sizes/${created.body.id}`).expect(204);
  });

  it('el codigo duplicado da 409', async () => {
    const response = await agent
      .post('/api/v1/admin/sizes')
      .send({ code: 'M', label: 'Otra M', sizeGroup: 'ropa' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
  });

  it('borrar una talla en uso da 409', async () => {
    const category = await findSeedCategory('pijamas');
    const size = await findSeedSize('L');
    const color = await makeColor();
    const product = await makeProduct({ categoryId: category.id });
    await makeVariant({ productId: product.id, sizeId: size.id, colorId: color.id });

    const response = await agent.delete(`/api/v1/admin/sizes/${size.id}`);
    expect(response.status).toBe(409);
    expect(response.body.error.message).toBe('Hay productos usando esta talla');
  });

  it('filtra por grupo', async () => {
    const calzado = (await agent.get('/api/v1/admin/sizes').query({ group: 'calzado' }))
      .body as SizeDto[];
    expect(calzado.map((size) => size.code)).toEqual(['35', '36', '37', '38', '39', '40']);

    const unica = (await agent.get('/api/v1/admin/sizes').query({ group: 'unica' }))
      .body as SizeDto[];
    expect(unica.map((size) => size.code)).toEqual(['U']);
  });

  it('no admite group y forCategory a la vez', async () => {
    const category = await findSeedCategory('pijamas');
    const response = await agent
      .get('/api/v1/admin/sizes')
      .query({ group: 'ropa', forCategory: category.id });

    expect(response.status).toBe(400);
  });
});
