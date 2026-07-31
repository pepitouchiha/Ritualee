import { access, rm } from 'node:fs/promises';
import path from 'node:path';

import type { ProductImageDto } from '@ritualee/shared';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeEach, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { findSeedCategory, makeColor, makeProduct } from '../factories.js';
import type { AdminAgent } from '../helpers/auth.js';
import { loginAsAdmin } from '../helpers/auth.js';
import { describeIfDb } from '../helpers/db.js';

const describeDb = await describeIfDb();
const app = createApp();

let agent: AdminAgent;
beforeEach(async () => {
  agent = await loginAsAdmin(app);
});

afterAll(async () => {
  // Limpia los archivos que generan estos tests.
  await rm(path.join(env.uploadDir, 'products'), { recursive: true, force: true });
});

function pngBuffer(width = 40, height = 50): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: { r: 162, g: 80, b: 102 } },
  })
    .png()
    .toBuffer();
}

async function fileExists(relativeKey: string): Promise<boolean> {
  try {
    await access(path.join(env.uploadDir, relativeKey));
    return true;
  } catch {
    return false;
  }
}

describeDb('Subida y gestion de imagenes (admin)', () => {
  it('sube un PNG, genera dos webp en disco y los sirve por /uploads', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: category.id });

    const response = await agent
      .post(`/api/v1/admin/products/${product.id}/images`)
      .attach('files', await pngBuffer(), { filename: 'foto.png', contentType: 'image/png' });

    expect(response.status).toBe(201);
    const images = response.body as ProductImageDto[];
    expect(images).toHaveLength(1);

    const image = images[0];
    expect(image?.url).toMatch(/\.webp$/);
    expect(image?.thumbUrl).toMatch(/-thumb\.webp$/);
    expect(image?.width).toBe(40);
    expect(image?.height).toBe(50);
    expect(image?.position).toBe(0);

    const storageKey = image!.url.replace('http://localhost:3000/uploads/', '');
    const thumbKey = image!.thumbUrl.replace('http://localhost:3000/uploads/', '');
    expect(await fileExists(storageKey)).toBe(true);
    expect(await fileExists(thumbKey)).toBe(true);

    const served = await request(app).get(`/uploads/${storageKey}`);
    expect(served.status).toBe(200);
    expect(served.headers['cache-control']).toContain('immutable');
  });

  it('un .txt renombrado a .png se rechaza con 415', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: category.id });

    const response = await agent
      .post(`/api/v1/admin/products/${product.id}/images`)
      .attach('files', Buffer.from('esto es texto plano, no una imagen'), {
        filename: 'trampa.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(415);
    expect(response.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('un mimetype no permitido se rechaza con 415', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: category.id });

    const response = await agent
      .post(`/api/v1/admin/products/${product.id}/images`)
      .attach('files', Buffer.from('%PDF-1.4'), {
        filename: 'documento.pdf',
        contentType: 'application/pdf',
      });

    expect(response.status).toBe(415);
  });

  it('edita alt y color, reordena y borra', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: category.id });
    const color = await makeColor();

    const upload = await agent
      .post(`/api/v1/admin/products/${product.id}/images`)
      .attach('files', await pngBuffer(), { filename: 'a.png', contentType: 'image/png' })
      .attach('files', await pngBuffer(30, 30), { filename: 'b.png', contentType: 'image/png' });

    expect(upload.status).toBe(201);
    const [first, second] = upload.body as ProductImageDto[];
    expect(second?.position).toBe(1);

    const patched = await agent
      .patch(`/api/v1/admin/images/${first!.id}`)
      .send({ alt: 'Pijama sobre fondo marfil', colorId: color.id });

    expect(patched.status).toBe(200);
    expect(patched.body.alt).toBe('Pijama sobre fondo marfil');
    expect(patched.body.colorId).toBe(color.id);

    const reordered = await agent
      .put(`/api/v1/admin/products/${product.id}/images/order`)
      .send({ imageIds: [second!.id, first!.id] });

    expect(reordered.status).toBe(200);
    expect((reordered.body as ProductImageDto[]).map((image) => image.id)).toEqual([
      second!.id,
      first!.id,
    ]);

    const storageKey = first!.url.replace('http://localhost:3000/uploads/', '');
    await agent.delete(`/api/v1/admin/images/${first!.id}`).expect(204);
    expect(await fileExists(storageKey)).toBe(false);
  });

  it('reordenar con un id ajeno al producto da 400', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: category.id });

    const upload = await agent
      .post(`/api/v1/admin/products/${product.id}/images`)
      .attach('files', await pngBuffer(), { filename: 'a.png', contentType: 'image/png' });

    const [image] = upload.body as ProductImageDto[];

    const response = await agent
      .put(`/api/v1/admin/products/${product.id}/images/order`)
      .send({ imageIds: [image!.id, '00000000-0000-4000-8000-000000000000'] });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('borrar el producto borra tambien sus archivos', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({ categoryId: category.id });

    const upload = await agent
      .post(`/api/v1/admin/products/${product.id}/images`)
      .attach('files', await pngBuffer(), { filename: 'a.png', contentType: 'image/png' });

    const [image] = upload.body as ProductImageDto[];
    const storageKey = image!.url.replace('http://localhost:3000/uploads/', '');

    await agent.delete(`/api/v1/admin/products/${product.id}`).expect(204);
    expect(await fileExists(storageKey)).toBe(false);
  });

  it('404 si el producto no existe', async () => {
    const response = await agent
      .post('/api/v1/admin/products/00000000-0000-4000-8000-000000000000/images')
      .attach('files', await pngBuffer(), { filename: 'a.png', contentType: 'image/png' });

    expect(response.status).toBe(404);
  });
});
