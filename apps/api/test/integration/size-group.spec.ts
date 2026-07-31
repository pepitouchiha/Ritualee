import type { SizeDto } from '@ritualee/shared';
import { beforeEach, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { pool } from '../../src/db/pool.js';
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

/**
 * Suite dedicada a D9. Cubre los tres caminos de escritura que pueden romper
 * la invariante, mas la red de seguridad del trigger.
 */
describeDb('D9 — grupos de talla', () => {
  it('camino 1: crear variante con talla de otro grupo -> 409 INCOMPATIBLE_SIZE_GROUP', async () => {
    const pijamas = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: pijamas.id });
    const color = await makeColor();

    const talla37 = await findSeedSize('37');
    const rechazada = await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: talla37.id, colorId: color.id });

    expect(rechazada.status).toBe(409);
    expect(rechazada.body.error.code).toBe('INCOMPATIBLE_SIZE_GROUP');
    expect(rechazada.body.error.message).toContain('“37”');
    expect(rechazada.body.error.message).toContain('Pijamas');

    const tallaM = await findSeedSize('M');
    await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: tallaM.id, colorId: color.id })
      .expect(201);

    const unica = await findSeedSize('U');
    await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: unica.id, colorId: color.id })
      .expect(201);
  });

  it('camino 1 (inverso): en pantuflas, la 38 entra y la M se rechaza', async () => {
    const pantuflas = await findSeedCategory('pantuflas');
    const product = await makeProduct({ categoryId: pantuflas.id });
    const color = await makeColor();

    const talla38 = await findSeedSize('38');
    await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: talla38.id, colorId: color.id })
      .expect(201);

    const tallaM = await findSeedSize('M');
    const rechazada = await agent
      .post(`/api/v1/admin/products/${product.id}/variants`)
      .send({ sizeId: tallaM.id, colorId: color.id });

    expect(rechazada.status).toBe(409);
    expect(rechazada.body.error.code).toBe('INCOMPATIBLE_SIZE_GROUP');
  });

  it('actualizar una variante a una talla de otro grupo tambien se bloquea', async () => {
    const pijamas = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: pijamas.id });
    const color = await makeColor();
    const tallaM = await findSeedSize('M');
    const talla37 = await findSeedSize('37');

    const variant = await makeVariant({
      productId: product.id,
      sizeId: tallaM.id,
      colorId: color.id,
    });

    const response = await agent
      .patch(`/api/v1/admin/variants/${variant.id}`)
      .send({ sizeId: talla37.id });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INCOMPATIBLE_SIZE_GROUP');
  });

  it('camino 2: mover un producto de pantuflas a pijamas -> 409 con las variantes en details', async () => {
    const pantuflas = await findSeedCategory('pantuflas');
    const pijamas = await findSeedCategory('pijamas');
    const color = await makeColor({ name: 'Marfil test' });

    const product = await makeProduct({ categoryId: pantuflas.id });
    const talla37 = await findSeedSize('37');
    const talla38 = await findSeedSize('38');

    const v37 = await makeVariant({ productId: product.id, sizeId: talla37.id, colorId: color.id });
    const v38 = await makeVariant({ productId: product.id, sizeId: talla38.id, colorId: color.id });

    const bloqueado = await agent
      .patch(`/api/v1/admin/products/${product.id}`)
      .send({ categoryId: pijamas.id });

    expect(bloqueado.status).toBe(409);
    expect(bloqueado.body.error.code).toBe('INCOMPATIBLE_SIZE_GROUP');
    expect(bloqueado.body.error.message).toContain('2 variantes');
    expect(bloqueado.body.error.details).toHaveLength(2);
    expect(
      bloqueado.body.error.details.map((d: { variantId: string }) => d.variantId).sort(),
    ).toEqual([v37.id, v38.id].sort());

    // El producto sigue en su categoria original.
    const sinCambios = await agent.get(`/api/v1/admin/products/${product.id}`);
    expect(sinCambios.body.categoryId).toBe(pantuflas.id);

    // Tras borrar las variantes conflictivas, el movimiento procede.
    await agent.delete(`/api/v1/admin/variants/${v37.id}`).expect(204);
    await agent.delete(`/api/v1/admin/variants/${v38.id}`).expect(204);

    const movido = await agent
      .patch(`/api/v1/admin/products/${product.id}`)
      .send({ categoryId: pijamas.id });

    expect(movido.status).toBe(200);
    expect(movido.body.categoryId).toBe(pijamas.id);
  });

  it('un producto de talla unica se mueve entre categorias de cualquier grupo', async () => {
    const pantuflas = await findSeedCategory('pantuflas');
    const pijamas = await findSeedCategory('pijamas');
    const unica = await findSeedSize('U');
    const color = await makeColor();

    const product = await makeProduct({ categoryId: pantuflas.id });
    await makeVariant({ productId: product.id, sizeId: unica.id, colorId: color.id });

    const aPijamas = await agent
      .patch(`/api/v1/admin/products/${product.id}`)
      .send({ categoryId: pijamas.id });
    expect(aPijamas.status).toBe(200);

    const deVuelta = await agent
      .patch(`/api/v1/admin/products/${product.id}`)
      .send({ categoryId: pantuflas.id });
    expect(deVuelta.status).toBe(200);
  });

  it('camino 3: cambiar el sizeGroup de una categoria en uso -> 409', async () => {
    const pantuflas = await findSeedCategory('pantuflas');
    const talla39 = await findSeedSize('39');
    const color = await makeColor();

    const product = await makeProduct({ categoryId: pantuflas.id });
    await makeVariant({ productId: product.id, sizeId: talla39.id, colorId: color.id });

    const response = await agent
      .patch(`/api/v1/admin/categories/${pantuflas.id}`)
      .send({ sizeGroup: 'ropa' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INCOMPATIBLE_SIZE_GROUP');
    expect(response.body.error.details).toHaveLength(1);
  });

  it('cambiar el grupo de una talla en uso por otra categoria -> 409', async () => {
    const pijamas = await findSeedCategory('pijamas');
    const tallaM = await findSeedSize('M');
    const color = await makeColor();

    const product = await makeProduct({ categoryId: pijamas.id });
    await makeVariant({ productId: product.id, sizeId: tallaM.id, colorId: color.id });

    const response = await agent
      .patch(`/api/v1/admin/sizes/${tallaM.id}`)
      .send({ sizeGroup: 'calzado' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INCOMPATIBLE_SIZE_GROUP');
  });

  it('red de seguridad: el TRIGGER rechaza un INSERT por SQL directo (SQLSTATE 23514)', async () => {
    const pijamas = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: pijamas.id });
    const color = await makeColor();
    const talla37 = await findSeedSize('37');
    const unica = await findSeedSize('U');

    // Salta el servicio: escribe directo en la base de datos.
    await expect(
      pool.query(
        'INSERT INTO product_variants (product_id, size_id, color_id) VALUES ($1, $2, $3)',
        [product.id, talla37.id, color.id],
      ),
    ).rejects.toMatchObject({ code: '23514' });

    // La talla unica si se acepta.
    await expect(
      pool.query(
        'INSERT INTO product_variants (product_id, size_id, color_id) VALUES ($1, $2, $3)',
        [product.id, unica.id, color.id],
      ),
    ).resolves.toMatchObject({ rowCount: 1 });
  });

  it('red de seguridad: el TRIGGER rechaza mover la categoria por SQL directo', async () => {
    const pantuflas = await findSeedCategory('pantuflas');
    const pijamas = await findSeedCategory('pijamas');
    const talla37 = await findSeedSize('37');
    const color = await makeColor();

    const product = await makeProduct({ categoryId: pantuflas.id });
    await makeVariant({ productId: product.id, sizeId: talla37.id, colorId: color.id });

    await expect(
      pool.query('UPDATE products SET category_id = $1 WHERE id = $2', [pijamas.id, product.id]),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('red de seguridad: el TRIGGER rechaza cambiar el grupo de la categoria por SQL directo', async () => {
    const pantuflas = await findSeedCategory('pantuflas');
    const talla37 = await findSeedSize('37');
    const color = await makeColor();

    const product = await makeProduct({ categoryId: pantuflas.id });
    await makeVariant({ productId: product.id, sizeId: talla37.id, colorId: color.id });

    await expect(
      pool.query('UPDATE categories SET size_group = $1 WHERE id = $2', ['ropa', pantuflas.id]),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('red de seguridad: el TRIGGER rechaza cambiar el grupo de una talla por SQL directo', async () => {
    const pijamas = await findSeedCategory('pijamas');
    const tallaM = await findSeedSize('M');
    const color = await makeColor();

    const product = await makeProduct({ categoryId: pijamas.id });
    await makeVariant({ productId: product.id, sizeId: tallaM.id, colorId: color.id });

    // Cambiar M de 'ropa' a 'calzado' deja la variante inconsistente.
    await expect(
      pool.query('UPDATE sizes SET size_group = $1 WHERE id = $2', ['calzado', tallaM.id]),
    ).rejects.toMatchObject({ code: '23514' });

    // Sin variantes afectadas, el cambio sí procede.
    const tallaXL = await findSeedSize('XL');
    await expect(
      pool.query('UPDATE sizes SET size_group = $1 WHERE id = $2', ['calzado', tallaXL.id]),
    ).resolves.toMatchObject({ rowCount: 1 });

    // Restaurar para que los tests siguientes no se rompan.
    await pool.query("UPDATE sizes SET size_group = 'ropa' WHERE id = $1", [tallaXL.id]);
  });

  it('GET /admin/sizes?forCategory devuelve solo el grupo de la categoria mas la unica', async () => {
    const pantuflas = await findSeedCategory('pantuflas');
    const pijamas = await findSeedCategory('pijamas');

    const calzado = await agent
      .get('/api/v1/admin/sizes')
      .query({ forCategory: pantuflas.id })
      .expect(200);

    const codigosCalzado = (calzado.body as SizeDto[]).map((size) => size.code);
    expect(codigosCalzado).toEqual(['35', '36', '37', '38', '39', '40', 'U']);
    expect(codigosCalzado).not.toContain('M');

    const ropa = await agent
      .get('/api/v1/admin/sizes')
      .query({ forCategory: pijamas.id })
      .expect(200);

    const codigosRopa = (ropa.body as SizeDto[]).map((size) => size.code);
    expect(codigosRopa).toEqual(['S', 'M', 'L', 'XL', 'U']);
    expect(codigosRopa).not.toContain('37');
  });

  it('GET /admin/sizes?forCategory con una categoria inexistente -> 404', async () => {
    const response = await agent
      .get('/api/v1/admin/sizes')
      .query({ forCategory: '00000000-0000-4000-8000-000000000000' });
    expect(response.status).toBe(404);
  });
});
