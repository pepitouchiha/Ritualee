import type { AdminProductDetailDto, AdminProductListItemDto, Paginated } from '@ritualee/shared';

import type { Db } from '../../../db/pool.js';
import { incompatibleSizeGroup, notFound, validation } from '../../../lib/errors.js';
import { removeStoredFiles } from '../../../lib/image-processor.js';
import { isValidSlug, slugify } from '../../../lib/slug.js';
import { mapAdminProductDetail, mapAdminProductListItem } from '../../catalog/catalog.mapper.js';
import {
  findAdminProducts,
  findCategoryById,
  findImagesByProductIds,
  findProductById,
  findVariantsByProductIds,
} from '../../catalog/catalog.repository.js';
import { loadListRelations, paginate } from '../../catalog/catalog.service.js';
import { findIncompatibleVariantsForProduct } from '../size-group.js';
import type { UpdateProductPatch } from './products.repository.js';
import {
  deleteProduct,
  findStorageKeysByProduct,
  insertProduct,
  updateProduct,
} from './products.repository.js';
import type {
  AdminProductListQuery,
  CreateProductBody,
  UpdateProductBody,
} from './products.schemas.js';

function resolveSlug(explicit: string | undefined, name: string): string {
  const slug = explicit ?? slugify(name);
  if (!isValidSlug(slug)) {
    throw validation('No pudimos generar un slug válido a partir del nombre', [
      { path: 'slug', message: 'Escribe un slug con minúsculas, números y guiones' },
    ]);
  }
  return slug;
}

export async function getAdminProductDetail(db: Db, id: string): Promise<AdminProductDetailDto> {
  const row = await findProductById(db, id);
  if (!row) throw notFound('Ese producto no existe');

  const [images, variants] = await Promise.all([
    findImagesByProductIds(db, [row.id]),
    findVariantsByProductIds(db, [row.id]),
  ]);

  return mapAdminProductDetail(row, images, variants);
}

export async function listAdminProducts(
  db: Db,
  query: AdminProductListQuery,
): Promise<Paginated<AdminProductListItemDto>> {
  const page = await findAdminProducts(db, {
    q: query.q,
    categoryId: query.categoryId,
    estado: query.estado,
    page: query.page,
    pageSize: query.pageSize,
  });

  const { primaryImages, colorsByProduct } = await loadListRelations(db, page.rows);
  const items = page.rows.map((row) =>
    mapAdminProductListItem(row, primaryImages.get(row.id), colorsByProduct.get(row.id) ?? []),
  );

  return paginate(items, query.page, query.pageSize, page.total);
}

export async function createProduct(
  db: Db,
  input: CreateProductBody,
): Promise<AdminProductDetailDto> {
  const category = await findCategoryById(db, input.categoryId);
  if (!category) throw notFound('Esa categoría no existe');

  const id = await insertProduct(db, {
    categoryId: input.categoryId,
    slug: resolveSlug(input.slug, input.name),
    name: input.name,
    shortDescription: input.shortDescription ?? null,
    description: input.description ?? null,
    composition: input.composition ?? null,
    careInstructions: input.careInstructions ?? null,
    priceCop: input.priceCop,
    isPublished: input.isPublished ?? false,
    isSoldOut: input.isSoldOut ?? false,
    position: input.position ?? 0,
  });

  return getAdminProductDetail(db, id);
}

export async function patchProduct(
  db: Db,
  id: string,
  input: UpdateProductBody,
): Promise<AdminProductDetailDto> {
  const current = await findProductById(db, id);
  if (!current) throw notFound('Ese producto no existe');

  if (input.categoryId && input.categoryId !== current.category_id) {
    const target = await findCategoryById(db, input.categoryId);
    if (!target) throw notFound('Esa categoría no existe');

    // D9: se bloquea el movimiento y se enumeran las variantes conflictivas.
    // Nada se borra sin una accion explicita de la administradora.
    const conflicts = await findIncompatibleVariantsForProduct(db, id, target.size_group);
    if (conflicts.length > 0) {
      throw incompatibleSizeGroup(
        `Este producto tiene ${conflicts.length} variantes con tallas que no aplican a la categoría destino. Elimínalas para poder moverlo.`,
        conflicts,
      );
    }
  }

  const patch: UpdateProductPatch = {};
  if (input.categoryId !== undefined) patch.category_id = input.categoryId;
  if (input.name !== undefined) patch.name = input.name;
  if (input.slug !== undefined) patch.slug = resolveSlug(input.slug, input.name ?? current.name);
  if (input.shortDescription !== undefined) patch.short_description = input.shortDescription;
  if (input.description !== undefined) patch.description = input.description;
  if (input.composition !== undefined) patch.composition = input.composition;
  if (input.careInstructions !== undefined) patch.care_instructions = input.careInstructions;
  if (input.priceCop !== undefined) patch.price_cop = input.priceCop;
  if (input.isPublished !== undefined) patch.is_published = input.isPublished;
  if (input.isSoldOut !== undefined) patch.is_sold_out = input.isSoldOut;
  if (input.position !== undefined) patch.position = input.position;

  const updated = await updateProduct(db, id, patch);
  if (!updated) throw notFound('Ese producto no existe');

  return getAdminProductDetail(db, id);
}

export async function setProductSoldOut(
  db: Db,
  id: string,
  isSoldOut: boolean,
): Promise<AdminProductDetailDto> {
  const updated = await updateProduct(db, id, { is_sold_out: isSoldOut });
  if (!updated) throw notFound('Ese producto no existe');
  return getAdminProductDetail(db, id);
}

/**
 * Borra el producto (variantes e imagenes caen por CASCADE) y despues los
 * archivos del disco. Si el borrado de archivos falla, se loguea: la fila ya
 * no existe y no vamos a revertir la transaccion por un huerfano en disco.
 */
export async function removeProduct(db: Db, id: string): Promise<void> {
  const current = await findProductById(db, id);
  if (!current) throw notFound('Ese producto no existe');

  const keys = await findStorageKeysByProduct(db, id);
  const deleted = await deleteProduct(db, id);
  if (!deleted) throw notFound('Ese producto no existe');

  await removeStoredFiles(keys.flatMap((row) => [row.storage_key, row.thumb_key]));
}
