import type { SizeGroup } from '@ritualee/shared';

import type { Db } from '../../db/pool.js';
import { toCount } from '../../lib/sql.js';

// ---------------------------------------------------------------------------
// Filas (snake_case). Se declaran como `type` y no `interface` porque `pg`
// exige un tipo con firma de indice implicita.
// ---------------------------------------------------------------------------

export type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  size_group: 'ropa' | 'calzado';
  position: number;
  is_active: boolean;
  product_count: string | number;
};

export type ColorRow = {
  id: string;
  slug: string;
  name: string;
  hex: string;
  hex_secondary: string | null;
  position: number;
};

export type SizeRow = {
  id: string;
  code: string;
  label: string;
  size_group: SizeGroup;
  position: number;
};

export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  description: string | null;
  composition: string | null;
  care_instructions: string | null;
  price_cop: number;
  is_published: boolean;
  is_sold_out: boolean;
  position: number;
  created_at: Date;
  updated_at: Date;
  category_id: string;
  category_slug: string;
  category_name: string;
  category_size_group: 'ropa' | 'calzado';
  variant_count: string | number;
  available_variant_count: string | number;
  image_count: string | number;
  total_count?: string | number;
};

export type ImageRow = {
  id: string;
  product_id: string;
  color_id: string | null;
  storage_key: string;
  thumb_key: string;
  alt_text: string;
  width: number;
  height: number;
  position: number;
};

export type VariantRow = {
  id: string;
  product_id: string;
  sku: string | null;
  is_sold_out: boolean;
  position: number;
  size_id: string;
  size_code: string;
  size_label: string;
  size_group: SizeGroup;
  size_position: number;
  color_id: string;
  color_slug: string;
  color_name: string;
  color_hex: string;
  color_hex_secondary: string | null;
  color_position: number;
};

// ---------------------------------------------------------------------------
// Categorias
// ---------------------------------------------------------------------------

const CATEGORY_SELECT = `
  SELECT c.id, c.slug, c.name, c.description, c.size_group, c.position, c.is_active,
         (SELECT count(*) FROM products p
           WHERE p.category_id = c.id AND p.is_published) AS product_count
  FROM categories c
`;

export async function findCategories(
  db: Db,
  options: { onlyActive: boolean },
): Promise<CategoryRow[]> {
  const where = options.onlyActive ? 'WHERE c.is_active' : '';
  const result = await db.query<CategoryRow>(
    `${CATEGORY_SELECT} ${where} ORDER BY c.position, c.name`,
  );
  return result.rows;
}

export async function findCategoryById(db: Db, id: string): Promise<CategoryRow | null> {
  const result = await db.query<CategoryRow>(`${CATEGORY_SELECT} WHERE c.id = $1`, [id]);
  return result.rows[0] ?? null;
}

export async function findCategoryBySlug(db: Db, slug: string): Promise<CategoryRow | null> {
  const result = await db.query<CategoryRow>(`${CATEGORY_SELECT} WHERE c.slug = $1`, [slug]);
  return result.rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Productos
// ---------------------------------------------------------------------------

const PRODUCT_COLUMNS = `
  p.id, p.slug, p.name, p.short_description, p.description, p.composition,
  p.care_instructions, p.price_cop, p.is_published, p.is_sold_out, p.position,
  p.created_at, p.updated_at,
  c.id AS category_id, c.slug AS category_slug, c.name AS category_name,
  c.size_group AS category_size_group,
  (SELECT count(*) FROM product_variants v WHERE v.product_id = p.id) AS variant_count,
  (SELECT count(*) FROM product_variants v
    WHERE v.product_id = p.id AND NOT v.is_sold_out) AS available_variant_count,
  (SELECT count(*) FROM product_images i WHERE i.product_id = p.id) AS image_count
`;

const PRODUCT_FROM = `
  FROM products p
  JOIN categories c ON c.id = p.category_id
`;

export type ProductSort = 'destacados' | 'recientes' | 'precio_asc' | 'precio_desc' | 'nombre';

/** Lista blanca de ordenaciones: el input del usuario nunca entra en el SQL. */
const SORT_SQL: Record<ProductSort, string> = {
  destacados: 'p.position ASC, p.created_at DESC, p.id',
  recientes: 'p.created_at DESC, p.id',
  precio_asc: 'p.price_cop ASC, p.name ASC, p.id',
  precio_desc: 'p.price_cop DESC, p.name ASC, p.id',
  nombre: 'p.name ASC, p.id',
};

export interface ProductQuery {
  conditions: string[];
  values: unknown[];
  orderBy: string;
  page: number;
  pageSize: number;
}

export interface ProductPage {
  rows: ProductRow[];
  total: number;
}

/**
 * Una sola consulta para pagina + total (`count(*) OVER ()`).
 * Si la pagina pedida esta fuera de rango no hay filas de las que leer el
 * total, y solo entonces se lanza una segunda consulta de conteo.
 */
async function runProductQuery(db: Db, query: ProductQuery): Promise<ProductPage> {
  const where = query.conditions.length > 0 ? `WHERE ${query.conditions.join(' AND ')}` : '';
  const values = [...query.values];
  const limitParam = values.push(query.pageSize);
  const offsetParam = values.push((query.page - 1) * query.pageSize);

  const result = await db.query<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS}, count(*) OVER () AS total_count
     ${PRODUCT_FROM} ${where}
     ORDER BY ${query.orderBy}
     LIMIT $${limitParam} OFFSET $${offsetParam}`,
    values,
  );

  const firstRow = result.rows[0];
  if (!firstRow) {
    return { rows: [], total: await countProducts(db, query) };
  }
  return { rows: result.rows, total: toCount(firstRow.total_count ?? 0) };
}

async function countProducts(db: Db, query: ProductQuery): Promise<number> {
  const where = query.conditions.length > 0 ? `WHERE ${query.conditions.join(' AND ')}` : '';
  const result = await db.query<{ total: string }>(
    `SELECT count(*) AS total ${PRODUCT_FROM} ${where}`,
    query.values,
  );
  return toCount(result.rows[0]?.total ?? 0);
}

export interface PublicProductFilters {
  categorySlug?: string | undefined;
  q?: string | undefined;
  sort: ProductSort;
  page: number;
  pageSize: number;
  soloDisponibles: boolean;
}

const AVAILABLE_CONDITION = `
  NOT p.is_sold_out
  AND EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND NOT v.is_sold_out)
`;

export async function findPublicProducts(
  db: Db,
  filters: PublicProductFilters,
): Promise<ProductPage> {
  const conditions = ['p.is_published', 'c.is_active'];
  const values: unknown[] = [];

  if (filters.categorySlug) {
    values.push(filters.categorySlug);
    conditions.push(`c.slug = $${values.length}`);
  }
  if (filters.q) {
    values.push(`%${filters.q}%`);
    conditions.push(`p.name ILIKE $${values.length}`);
  }
  if (filters.soloDisponibles) {
    conditions.push(`(${AVAILABLE_CONDITION})`);
  }

  return runProductQuery(db, {
    conditions,
    values,
    orderBy: SORT_SQL[filters.sort],
    page: filters.page,
    pageSize: filters.pageSize,
  });
}

export type AdminProductEstado = 'todos' | 'publicados' | 'borradores' | 'agotados';

export interface AdminProductFilters {
  q?: string | undefined;
  categoryId?: string | undefined;
  estado: AdminProductEstado;
  page: number;
  pageSize: number;
}

export async function findAdminProducts(
  db: Db,
  filters: AdminProductFilters,
): Promise<ProductPage> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.q) {
    values.push(`%${filters.q}%`);
    conditions.push(`p.name ILIKE $${values.length}`);
  }
  if (filters.categoryId) {
    values.push(filters.categoryId);
    conditions.push(`p.category_id = $${values.length}`);
  }
  if (filters.estado === 'publicados') conditions.push('p.is_published');
  if (filters.estado === 'borradores') conditions.push('NOT p.is_published');
  if (filters.estado === 'agotados') conditions.push(`NOT (${AVAILABLE_CONDITION})`);

  return runProductQuery(db, {
    conditions,
    values,
    orderBy: 'p.updated_at DESC, p.id',
    page: filters.page,
    pageSize: filters.pageSize,
  });
}

export async function findProductBySlug(
  db: Db,
  slug: string,
  options: { onlyPublished: boolean },
): Promise<ProductRow | null> {
  const conditions = ['p.slug = $1'];
  if (options.onlyPublished) conditions.push('p.is_published', 'c.is_active');
  const result = await db.query<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} ${PRODUCT_FROM} WHERE ${conditions.join(' AND ')}`,
    [slug],
  );
  return result.rows[0] ?? null;
}

export async function findProductById(db: Db, id: string): Promise<ProductRow | null> {
  const result = await db.query<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} ${PRODUCT_FROM} WHERE p.id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Variantes, imagenes y colores por lote (nada de N+1)
// ---------------------------------------------------------------------------

export async function findVariantsByProductIds(
  db: Db,
  productIds: string[],
): Promise<VariantRow[]> {
  if (productIds.length === 0) return [];
  const result = await db.query<VariantRow>(
    `SELECT v.id, v.product_id, v.sku, v.is_sold_out, v.position,
            s.id AS size_id, s.code AS size_code, s.label AS size_label,
            s.size_group AS size_group, s.position AS size_position,
            col.id AS color_id, col.slug AS color_slug, col.name AS color_name,
            col.hex AS color_hex, col.hex_secondary AS color_hex_secondary,
            col.position AS color_position
     FROM product_variants v
     JOIN sizes s ON s.id = v.size_id
     JOIN colors col ON col.id = v.color_id
     WHERE v.product_id = ANY($1::uuid[])
     ORDER BY v.product_id, s.position, s.code, col.position, col.name`,
    [productIds],
  );
  return result.rows;
}

export async function findVariantById(db: Db, variantId: string): Promise<VariantRow | null> {
  const result = await db.query<VariantRow>(
    `SELECT v.id, v.product_id, v.sku, v.is_sold_out, v.position,
            s.id AS size_id, s.code AS size_code, s.label AS size_label,
            s.size_group AS size_group, s.position AS size_position,
            col.id AS color_id, col.slug AS color_slug, col.name AS color_name,
            col.hex AS color_hex, col.hex_secondary AS color_hex_secondary,
            col.position AS color_position
     FROM product_variants v
     JOIN sizes s ON s.id = v.size_id
     JOIN colors col ON col.id = v.color_id
     WHERE v.id = $1`,
    [variantId],
  );
  return result.rows[0] ?? null;
}

export async function findImagesByProductIds(db: Db, productIds: string[]): Promise<ImageRow[]> {
  if (productIds.length === 0) return [];
  const result = await db.query<ImageRow>(
    `SELECT id, product_id, color_id, storage_key, thumb_key, alt_text, width, height, position
     FROM product_images
     WHERE product_id = ANY($1::uuid[])
     ORDER BY product_id, position, created_at`,
    [productIds],
  );
  return result.rows;
}

/** Imagen principal (menor `position`) de cada producto, en una sola consulta. */
export async function findPrimaryImagesByProductIds(
  db: Db,
  productIds: string[],
): Promise<ImageRow[]> {
  if (productIds.length === 0) return [];
  const result = await db.query<ImageRow>(
    `SELECT DISTINCT ON (product_id)
            id, product_id, color_id, storage_key, thumb_key, alt_text, width, height, position
     FROM product_images
     WHERE product_id = ANY($1::uuid[])
     ORDER BY product_id, position, created_at`,
    [productIds],
  );
  return result.rows;
}

export type ProductColorRow = ColorRow & { product_id: string };

/** Colores distintos con al menos una variante, por producto. */
export async function findColorsByProductIds(
  db: Db,
  productIds: string[],
): Promise<ProductColorRow[]> {
  if (productIds.length === 0) return [];
  const result = await db.query<ProductColorRow>(
    `SELECT v.product_id, col.id, col.slug, col.name, col.hex, col.hex_secondary, col.position
     FROM product_variants v
     JOIN colors col ON col.id = v.color_id
     WHERE v.product_id = ANY($1::uuid[])
     GROUP BY v.product_id, col.id, col.slug, col.name, col.hex, col.hex_secondary, col.position
     ORDER BY v.product_id, col.position, col.name`,
    [productIds],
  );
  return result.rows;
}
