import type { CategorySizeGroup, SizeGroup } from '@ritualee/shared';

import { pool } from '../src/db/pool.js';
import { slugify } from '../src/lib/slug.js';

let counter = 0;
function unique(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface CategoryFixture {
  id: string;
  slug: string;
  name: string;
  sizeGroup: CategorySizeGroup;
}

export async function makeCategory(
  overrides: Partial<CategoryFixture> & { isActive?: boolean; position?: number } = {},
): Promise<CategoryFixture> {
  const name = overrides.name ?? unique('Categoria');
  const slug = overrides.slug ?? slugify(name);
  const sizeGroup = overrides.sizeGroup ?? 'ropa';

  const result = await pool.query<{ id: string }>(
    `INSERT INTO categories (slug, name, size_group, position, is_active)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [slug, name, sizeGroup, overrides.position ?? 0, overrides.isActive ?? true],
  );
  const id = result.rows[0]?.id;
  if (!id) throw new Error('No se pudo crear la categoria de prueba');
  return { id, slug, name, sizeGroup };
}

/** Categoria de grupo `calzado` lista para los tests de D9. */
export function makeShoeCategory(
  overrides: Partial<CategoryFixture> = {},
): Promise<CategoryFixture> {
  return makeCategory({ ...overrides, sizeGroup: 'calzado' });
}

export interface ColorFixture {
  id: string;
  slug: string;
  name: string;
  hex: string;
}

export async function makeColor(overrides: Partial<ColorFixture> = {}): Promise<ColorFixture> {
  const name = overrides.name ?? unique('Color');
  const slug = overrides.slug ?? slugify(name);
  const hex = overrides.hex ?? '#a25066';

  const result = await pool.query<{ id: string }>(
    'INSERT INTO colors (slug, name, hex) VALUES ($1, $2, $3) RETURNING id',
    [slug, name, hex],
  );
  const id = result.rows[0]?.id;
  if (!id) throw new Error('No se pudo crear el color de prueba');
  return { id, slug, name, hex };
}

export interface SizeFixture {
  id: string;
  code: string;
  label: string;
  sizeGroup: SizeGroup;
}

export async function makeSize(overrides: Partial<SizeFixture> = {}): Promise<SizeFixture> {
  const code = overrides.code ?? unique('T').slice(0, 10);
  const label = overrides.label ?? `Talla ${code}`;
  const sizeGroup = overrides.sizeGroup ?? 'ropa';

  const result = await pool.query<{ id: string }>(
    'INSERT INTO sizes (code, label, size_group) VALUES ($1, $2, $3) RETURNING id',
    [code, label, sizeGroup],
  );
  const id = result.rows[0]?.id;
  if (!id) throw new Error('No se pudo crear la talla de prueba');
  return { id, code, label, sizeGroup };
}

/** Busca una talla del seed por codigo (S, M, 37, U...). */
export async function findSeedSize(code: string): Promise<SizeFixture> {
  const result = await pool.query<{
    id: string;
    code: string;
    label: string;
    size_group: SizeGroup;
  }>('SELECT id, code, label, size_group FROM sizes WHERE code = $1', [code]);
  const row = result.rows[0];
  if (!row) throw new Error(`El seed no tiene la talla "${code}"`);
  return { id: row.id, code: row.code, label: row.label, sizeGroup: row.size_group };
}

export async function findSeedCategory(slug: string): Promise<CategoryFixture> {
  const result = await pool.query<{
    id: string;
    slug: string;
    name: string;
    size_group: CategorySizeGroup;
  }>('SELECT id, slug, name, size_group FROM categories WHERE slug = $1', [slug]);
  const row = result.rows[0];
  if (!row) throw new Error(`El seed no tiene la categoria "${slug}"`);
  return { id: row.id, slug: row.slug, name: row.name, sizeGroup: row.size_group };
}

export interface ProductFixture {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  priceCop: number;
}

export interface MakeProductOptions {
  categoryId?: string;
  name?: string;
  slug?: string;
  priceCop?: number;
  isPublished?: boolean;
  isSoldOut?: boolean;
  position?: number;
  shortDescription?: string | null;
}

export async function makeProduct(options: MakeProductOptions = {}): Promise<ProductFixture> {
  const categoryId = options.categoryId ?? (await makeCategory()).id;
  const name = options.name ?? unique('Producto');
  const slug = options.slug ?? slugify(name);
  const priceCop = options.priceCop ?? 189000;

  const result = await pool.query<{ id: string }>(
    `INSERT INTO products
       (category_id, slug, name, short_description, price_cop, is_published, is_sold_out, position)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id`,
    [
      categoryId,
      slug,
      name,
      options.shortDescription ?? null,
      priceCop,
      options.isPublished ?? true,
      options.isSoldOut ?? false,
      options.position ?? 0,
    ],
  );
  const id = result.rows[0]?.id;
  if (!id) throw new Error('No se pudo crear el producto de prueba');
  return { id, slug, name, categoryId, priceCop };
}

export interface VariantFixture {
  id: string;
  productId: string;
  sizeId: string;
  colorId: string;
}

export async function makeVariant(options: {
  productId: string;
  sizeId?: string;
  colorId?: string;
  isSoldOut?: boolean;
  position?: number;
  sku?: string | null;
}): Promise<VariantFixture> {
  const sizeId = options.sizeId ?? (await makeSize()).id;
  const colorId = options.colorId ?? (await makeColor()).id;

  const result = await pool.query<{ id: string }>(
    `INSERT INTO product_variants (product_id, size_id, color_id, is_sold_out, position, sku)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      options.productId,
      sizeId,
      colorId,
      options.isSoldOut ?? false,
      options.position ?? 0,
      options.sku ?? null,
    ],
  );
  const id = result.rows[0]?.id;
  if (!id) throw new Error('No se pudo crear la variante de prueba');
  return { id, productId: options.productId, sizeId, colorId };
}

export async function makeImage(options: {
  productId: string;
  position?: number;
  colorId?: string | null;
}): Promise<{ id: string; storageKey: string; thumbKey: string }> {
  const base = unique('img');
  const storageKey = `products/${options.productId}/${base}.webp`;
  const thumbKey = `products/${options.productId}/${base}-thumb.webp`;

  const result = await pool.query<{ id: string }>(
    `INSERT INTO product_images
       (product_id, color_id, storage_key, thumb_key, width, height, position, alt_text)
     VALUES ($1, $2, $3, $4, 1200, 1500, $5, 'foto de prueba')
     RETURNING id`,
    [options.productId, options.colorId ?? null, storageKey, thumbKey, options.position ?? 0],
  );
  const id = result.rows[0]?.id;
  if (!id) throw new Error('No se pudo crear la imagen de prueba');
  return { id, storageKey, thumbKey };
}
