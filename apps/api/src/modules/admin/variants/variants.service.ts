import type { ProductVariantDto } from '@ritualee/shared';
import { isSizeAllowedForCategory } from '@ritualee/shared';

import type { Db } from '../../../db/pool.js';
import { incompatibleSizeGroup, notFound } from '../../../lib/errors.js';
import { mapVariant } from '../../catalog/catalog.mapper.js';
import type { ProductRow } from '../../catalog/catalog.repository.js';
import { findProductById, findVariantById } from '../../catalog/catalog.repository.js';
import { findColorById } from '../colors/colors.repository.js';
import { findSizeById } from '../sizes/sizes.repository.js';
import type { UpdateVariantPatch } from './variants.repository.js';
import {
  deleteVariant,
  insertVariant,
  nextVariantPosition,
  updateVariant,
} from './variants.repository.js';
import type { CreateVariantBody, UpdateVariantBody } from './variants.schemas.js';

/**
 * D9: unica validacion de compatibilidad talla <-> categoria en el servicio.
 * Usa `isSizeAllowedForCategory()` de `@ritualee/shared`; nadie reimplementa la regla.
 */
async function assertSizeFitsProduct(db: Db, product: ProductRow, sizeId: string): Promise<void> {
  const size = await findSizeById(db, sizeId);
  if (!size) throw notFound('Esa talla no existe');

  if (!isSizeAllowedForCategory(size.size_group, product.category_size_group)) {
    throw incompatibleSizeGroup(
      `La talla “${size.code}” no aplica a productos de la categoría “${product.category_name}”.`,
    );
  }
}

async function requireProduct(db: Db, productId: string): Promise<ProductRow> {
  const product = await findProductById(db, productId);
  if (!product) throw notFound('Ese producto no existe');
  return product;
}

async function requireVariant(db: Db, variantId: string) {
  const variant = await findVariantById(db, variantId);
  if (!variant) throw notFound('Esa variante no existe');
  return variant;
}

export async function createVariant(
  db: Db,
  productId: string,
  input: CreateVariantBody,
): Promise<ProductVariantDto> {
  const product = await requireProduct(db, productId);

  const color = await findColorById(db, input.colorId);
  if (!color) throw notFound('Ese color no existe');

  await assertSizeFitsProduct(db, product, input.sizeId);

  const id = await insertVariant(db, {
    productId,
    sizeId: input.sizeId,
    colorId: input.colorId,
    sku: input.sku ?? null,
    isSoldOut: input.isSoldOut ?? false,
    position: input.position ?? (await nextVariantPosition(db, productId)),
  });

  const created = await findVariantById(db, id);
  if (!created) throw notFound('Esa variante no existe');
  return mapVariant(created);
}

export async function patchVariant(
  db: Db,
  variantId: string,
  input: UpdateVariantBody,
): Promise<ProductVariantDto> {
  const current = await requireVariant(db, variantId);
  const product = await requireProduct(db, current.product_id);

  if (input.sizeId && input.sizeId !== current.size_id) {
    await assertSizeFitsProduct(db, product, input.sizeId);
  }
  if (input.colorId && input.colorId !== current.color_id) {
    const color = await findColorById(db, input.colorId);
    if (!color) throw notFound('Ese color no existe');
  }

  const patch: UpdateVariantPatch = {};
  if (input.sizeId !== undefined) patch.size_id = input.sizeId;
  if (input.colorId !== undefined) patch.color_id = input.colorId;
  if (input.sku !== undefined) patch.sku = input.sku;
  if (input.isSoldOut !== undefined) patch.is_sold_out = input.isSoldOut;
  if (input.position !== undefined) patch.position = input.position;

  const updated = await updateVariant(db, variantId, patch);
  if (!updated) throw notFound('Esa variante no existe');

  const after = await findVariantById(db, variantId);
  if (!after) throw notFound('Esa variante no existe');
  return mapVariant(after);
}

export async function setVariantSoldOut(
  db: Db,
  variantId: string,
  isSoldOut: boolean,
): Promise<ProductVariantDto> {
  await requireVariant(db, variantId);
  await updateVariant(db, variantId, { is_sold_out: isSoldOut });

  const after = await findVariantById(db, variantId);
  if (!after) throw notFound('Esa variante no existe');
  return mapVariant(after);
}

export async function removeVariant(db: Db, variantId: string): Promise<void> {
  await requireVariant(db, variantId);
  const deleted = await deleteVariant(db, variantId);
  if (!deleted) throw notFound('Esa variante no existe');
}
