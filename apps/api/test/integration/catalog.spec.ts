import type {
  CategoryDto,
  Paginated,
  ProductDetailDto,
  ProductListItemDto,
} from '@ritualee/shared';
import request from 'supertest';
import { expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import type { Db } from '../../src/db/pool.js';
import { pool } from '../../src/db/pool.js';
import { listPublicProducts } from '../../src/modules/catalog/catalog.service.js';
import {
  findSeedCategory,
  findSeedSize,
  makeCategory,
  makeColor,
  makeImage,
  makeProduct,
  makeVariant,
} from '../factories.js';
import { describeIfDb } from '../helpers/db.js';

const describeDb = await describeIfDb();
const app = createApp();

/** Producto publicado con una variante disponible. */
async function publishedProduct(options: Parameters<typeof makeProduct>[0] = {}) {
  const product = await makeProduct({ isPublished: true, ...options });
  await makeVariant({ productId: product.id });
  return product;
}

describeDb('GET /api/v1/categories', () => {
  it('devuelve solo las activas, ordenadas, con el conteo de publicados', async () => {
    const activa = await makeCategory({ name: 'Visible', position: 0 });
    await makeCategory({ name: 'Oculta', position: 1, isActive: false });

    await makeProduct({ categoryId: activa.id, isPublished: true });
    await makeProduct({ categoryId: activa.id, isPublished: false });

    const response = await request(app).get('/api/v1/categories');
    expect(response.status).toBe(200);

    const categories = response.body as CategoryDto[];
    const slugs = categories.map((category) => category.slug);
    expect(slugs).toContain(activa.slug);
    expect(slugs).not.toContain('oculta');

    const found = categories.find((category) => category.slug === activa.slug);
    expect(found?.productCount).toBe(1);
    expect(found?.sizeGroup).toBe('ropa');
    expect(found?.isActive).toBe(true);
  });

  it('el endpoint publico nunca expone una categoria inactiva', async () => {
    await makeCategory({ name: 'Inactiva publica', isActive: false });

    const response = await request(app).get('/api/v1/categories');
    const categories = response.body as CategoryDto[];

    expect(categories.map((category) => category.slug)).not.toContain('inactiva-publica');
    // Todo lo que sale por el catalogo publico esta activo, por definicion.
    expect(categories.every((category) => category.isActive)).toBe(true);
  });

  it('incluye las 4 categorias del seed y ninguna llamada "accesorios"', async () => {
    const response = await request(app).get('/api/v1/categories');
    const slugs = (response.body as CategoryDto[]).map((category) => category.slug);

    expect(slugs).toEqual(
      expect.arrayContaining(['pijamas', 'batas', 'pantuflas', 'sets-de-descanso']),
    );
    expect(slugs).not.toContain('accesorios');
  });
});

describeDb('GET /api/v1/products', () => {
  it('pagina y devuelve el total correcto', async () => {
    const category = await makeCategory();
    for (let index = 0; index < 25; index += 1) {
      await publishedProduct({ categoryId: category.id, position: index });
    }

    const response = await request(app).get('/api/v1/products').query({ pageSize: 12, page: 1 });
    expect(response.status).toBe(200);

    const body = response.body as Paginated<ProductListItemDto>;
    expect(body.items).toHaveLength(12);
    expect(body.total).toBe(25);
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(12);
    expect(body.totalPages).toBe(3);
  });

  it('una pagina fuera de rango devuelve items vacios sin perder el total', async () => {
    const category = await makeCategory();
    await publishedProduct({ categoryId: category.id });

    const response = await request(app).get('/api/v1/products').query({ page: 99 });
    const body = response.body as Paginated<ProductListItemDto>;

    expect(response.status).toBe(200);
    expect(body.items).toEqual([]);
    expect(body.total).toBe(1);
  });

  it('resuelve la pagina con 3 consultas como maximo (nada de N+1)', async () => {
    const category = await makeCategory();
    for (let index = 0; index < 25; index += 1) {
      const product = await publishedProduct({ categoryId: category.id, position: index });
      await makeImage({ productId: product.id });
    }

    let queries = 0;
    const spy: Db = {
      query: ((text: string, values?: unknown[]) => {
        queries += 1;
        return pool.query(text, values);
      }) as Db['query'],
    };

    const result = await listPublicProducts(spy, {
      sort: 'destacados',
      page: 1,
      pageSize: 12,
      soloDisponibles: false,
    });

    expect(result.items).toHaveLength(12);
    expect(result.total).toBe(25);
    expect(queries).toBeLessThanOrEqual(3);
  });

  it('filtra por categoria y responde 404 si el slug no existe', async () => {
    const pijamas = await findSeedCategory('pijamas');
    const otra = await makeCategory({ name: 'Otra cosa' });

    await publishedProduct({ categoryId: pijamas.id, name: 'Pijama de prueba' });
    await publishedProduct({ categoryId: otra.id, name: 'Producto ajeno' });

    const ok = await request(app).get('/api/v1/products').query({ category: 'pijamas' });
    const body = ok.body as Paginated<ProductListItemDto>;
    expect(ok.status).toBe(200);
    expect(body.total).toBe(1);
    expect(body.items[0]?.name).toBe('Pijama de prueba');

    const missing = await request(app)
      .get('/api/v1/products')
      .query({ category: 'categoria-que-no-existe' });
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });

  it('busca por nombre con q', async () => {
    const category = await makeCategory();
    await publishedProduct({ categoryId: category.id, name: 'Bata Satín Aurora' });
    await publishedProduct({ categoryId: category.id, name: 'Pantuflas Nube' });

    const response = await request(app).get('/api/v1/products').query({ q: 'satín' });
    const body = response.body as Paginated<ProductListItemDto>;

    expect(body.total).toBe(1);
    expect(body.items[0]?.name).toBe('Bata Satín Aurora');
  });

  it('aplica los 5 ordenes del contrato', async () => {
    const category = await makeCategory();
    await publishedProduct({ categoryId: category.id, name: 'Aaa', priceCop: 300000, position: 2 });
    await publishedProduct({ categoryId: category.id, name: 'Bbb', priceCop: 100000, position: 0 });
    await publishedProduct({ categoryId: category.id, name: 'Ccc', priceCop: 200000, position: 1 });

    const names = async (sort: string): Promise<string[]> => {
      const response = await request(app).get('/api/v1/products').query({ sort });
      expect(response.status).toBe(200);
      return (response.body as Paginated<ProductListItemDto>).items.map((item) => item.name);
    };

    expect(await names('destacados')).toEqual(['Bbb', 'Ccc', 'Aaa']);
    expect(await names('precio_asc')).toEqual(['Bbb', 'Ccc', 'Aaa']);
    expect(await names('precio_desc')).toEqual(['Aaa', 'Ccc', 'Bbb']);
    expect(await names('nombre')).toEqual(['Aaa', 'Bbb', 'Ccc']);
    expect((await names('recientes')).sort()).toEqual(['Aaa', 'Bbb', 'Ccc']);
  });

  it('rechaza parametros invalidos con 400 y details', async () => {
    const response = await request(app).get('/api/v1/products').query({ sort: 'inventado' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(response.body.error.details)).toBe(true);
  });

  it('soloDisponibles excluye los efectivamente agotados', async () => {
    const category = await makeCategory();

    const disponible = await publishedProduct({ categoryId: category.id, name: 'Disponible' });
    const agotadoMaestro = await makeProduct({
      categoryId: category.id,
      name: 'Agotado maestro',
      isPublished: true,
      isSoldOut: true,
    });
    await makeVariant({ productId: agotadoMaestro.id });

    const sinVariantesLibres = await makeProduct({
      categoryId: category.id,
      name: 'Sin variantes libres',
      isPublished: true,
    });
    await makeVariant({ productId: sinVariantesLibres.id, isSoldOut: true });

    const todos = await request(app).get('/api/v1/products');
    expect((todos.body as Paginated<ProductListItemDto>).total).toBe(3);

    const response = await request(app).get('/api/v1/products').query({ soloDisponibles: true });
    const body = response.body as Paginated<ProductListItemDto>;

    expect(body.total).toBe(1);
    expect(body.items[0]?.id).toBe(disponible.id);
  });

  it('calcula el isSoldOut efectivo (D1) y no lo delega al frontend', async () => {
    const category = await makeCategory();
    const product = await makeProduct({ categoryId: category.id, isPublished: true });
    await makeVariant({ productId: product.id, isSoldOut: true });

    const response = await request(app).get('/api/v1/products');
    const item = (response.body as Paginated<ProductListItemDto>).items[0];

    expect(item?.isSoldOut).toBe(true);
  });

  it('no muestra productos despublicados ni de categorias inactivas', async () => {
    const inactiva = await makeCategory({ isActive: false });
    await publishedProduct({ categoryId: inactiva.id, name: 'De categoria inactiva' });

    const category = await makeCategory();
    await makeProduct({ categoryId: category.id, isPublished: false, name: 'Borrador' });

    const response = await request(app).get('/api/v1/products');
    expect((response.body as Paginated<ProductListItemDto>).total).toBe(0);
  });

  it('devuelve imagen principal y colores sin consultas por producto', async () => {
    const color = await makeColor({ name: 'Rosa test', hex: '#dfb1be' });
    const category = await makeCategory();
    const product = await makeProduct({ categoryId: category.id, isPublished: true });
    await makeVariant({ productId: product.id, colorId: color.id });
    await makeImage({ productId: product.id, position: 1 });
    const primary = await makeImage({ productId: product.id, position: 0 });

    const response = await request(app).get('/api/v1/products');
    const item = (response.body as Paginated<ProductListItemDto>).items[0];

    expect(item?.primaryImage?.url).toBe(`http://localhost:3000/uploads/${primary.storageKey}`);
    expect(item?.primaryImage?.thumbUrl).toBe(`http://localhost:3000/uploads/${primary.thumbKey}`);
    expect(item?.colors.map((c) => c.name)).toEqual(['Rosa test']);
  });
});

describeDb('GET /api/v1/products/:slug', () => {
  it('devuelve el detalle con variantes, tallas y colores ordenados', async () => {
    const category = await findSeedCategory('pijamas');
    const product = await makeProduct({
      categoryId: category.id,
      isPublished: true,
      name: 'Pijama Detalle',
    });

    const s = await findSeedSize('S');
    const m = await findSeedSize('M');
    const rosa = await makeColor({ name: 'Rosa palo test', hex: '#dfb1be' });

    await makeVariant({ productId: product.id, sizeId: m.id, colorId: rosa.id });
    await makeVariant({ productId: product.id, sizeId: s.id, colorId: rosa.id });

    const response = await request(app).get(`/api/v1/products/${product.slug}`);
    expect(response.status).toBe(200);

    const detail = response.body as ProductDetailDto;
    expect(detail.slug).toBe(product.slug);
    expect(detail.variants).toHaveLength(2);
    expect(detail.sizes.map((size) => size.code)).toEqual(['S', 'M']);
    expect(detail.colors).toHaveLength(1);
    expect(detail.category.slug).toBe('pijamas');
    expect(typeof detail.createdAt).toBe('string');
  });

  it('404 si no existe o no esta publicado', async () => {
    const borrador = await makeProduct({ isPublished: false });

    expect((await request(app).get('/api/v1/products/no-existe')).status).toBe(404);

    const response = await request(app).get(`/api/v1/products/${borrador.slug}`);
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});

describeDb('rutas y errores generales', () => {
  it('una ruta inexistente devuelve el envelope con NOT_FOUND', async () => {
    const response = await request(app).get('/api/v1/no-existe');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: expect.stringContaining('No existe la ruta') },
    });
  });

  it('GET /health responde con el estado de la base de datos', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', db: 'up' });
  });

  it('GET /api/v1/config expone la configuracion de la tienda', async () => {
    const response = await request(app).get('/api/v1/config');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      currency: 'COP',
      whatsappPhone: expect.stringMatching(/^[1-9]\d{7,14}$/),
      whatsappGreeting: 'Hola, quiero comprar los siguientes productos:',
    });
  });
});
