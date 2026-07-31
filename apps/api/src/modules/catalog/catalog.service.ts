import type {
  CategoryDto,
  Paginated,
  ProductDetailDto,
  ProductListItemDto,
} from '@ritualee/shared';

import type { Db } from '../../db/pool.js';
import { notFound } from '../../lib/errors.js';
import { mapCategory, mapProductDetail, mapProductListItem } from './catalog.mapper.js';
import type { ColorRow, ImageRow, ProductRow } from './catalog.repository.js';
import {
  findCategories,
  findCategoryBySlug,
  findColorsByProductIds,
  findImagesByProductIds,
  findPrimaryImagesByProductIds,
  findProductBySlug,
  findPublicProducts,
  findVariantsByProductIds,
  type PublicProductFilters,
} from './catalog.repository.js';

export function paginate<T>(
  items: T[],
  page: number,
  pageSize: number,
  total: number,
): Paginated<T> {
  return {
    items,
    page,
    pageSize,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}

export async function listCategories(db: Db, onlyActive = true): Promise<CategoryDto[]> {
  const rows = await findCategories(db, { onlyActive });
  return rows.map(mapCategory);
}

/**
 * Imagen principal y colores de un lote de productos.
 * Dos consultas fijas, independientemente del numero de productos (nada de N+1).
 */
export async function loadListRelations(
  db: Db,
  rows: ProductRow[],
): Promise<{
  primaryImages: Map<string, ImageRow>;
  colorsByProduct: Map<string, ColorRow[]>;
}> {
  const productIds = rows.map((row) => row.id);
  const [images, colors] = await Promise.all([
    findPrimaryImagesByProductIds(db, productIds),
    findColorsByProductIds(db, productIds),
  ]);

  const primaryImages = new Map<string, ImageRow>();
  for (const image of images) primaryImages.set(image.product_id, image);

  const colorsByProduct = new Map<string, ColorRow[]>();
  for (const color of colors) {
    const bucket = colorsByProduct.get(color.product_id) ?? [];
    bucket.push(color);
    colorsByProduct.set(color.product_id, bucket);
  }

  return { primaryImages, colorsByProduct };
}

export async function listPublicProducts(
  db: Db,
  filters: PublicProductFilters,
): Promise<Paginated<ProductListItemDto>> {
  if (filters.categorySlug) {
    const category = await findCategoryBySlug(db, filters.categorySlug);
    if (!category) throw notFound('Esa categoría no existe');
  }

  const page = await findPublicProducts(db, filters);
  const { primaryImages, colorsByProduct } = await loadListRelations(db, page.rows);

  const items = page.rows.map((row) =>
    mapProductListItem(row, primaryImages.get(row.id), colorsByProduct.get(row.id) ?? []),
  );

  return paginate(items, filters.page, filters.pageSize, page.total);
}

export async function getPublicProductDetail(db: Db, slug: string): Promise<ProductDetailDto> {
  const row = await findProductBySlug(db, slug, { onlyPublished: true });
  if (!row) throw notFound('No encontramos ese producto');

  const [images, variants] = await Promise.all([
    findImagesByProductIds(db, [row.id]),
    findVariantsByProductIds(db, [row.id]),
  ]);

  return mapProductDetail(row, images, variants);
}
