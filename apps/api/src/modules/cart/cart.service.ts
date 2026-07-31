import type { CartValidateResponse, CartValidatedItemDto } from '@ritualee/shared';

import type { Db } from '../../db/pool.js';
import { computeVariantAvailable, toPublicUrl } from '../catalog/catalog.mapper.js';
import { findCartVariants } from './cart.repository.js';
import type { CartValidateBody } from './cart.schemas.js';

/**
 * Revalidacion del carrito (D2). Solo lectura: refresca precio y
 * disponibilidad de lo que el navegador tenia en `localStorage`.
 *
 * Un item que ya no exista, cuyo producto este despublicado o cuya categoria
 * este inactiva se devuelve con `exists: false`; nunca se responde 404.
 */
export async function validateCart(db: Db, body: CartValidateBody): Promise<CartValidateResponse> {
  const variantIds = [...new Set(body.items.map((item) => item.variantId))];
  const rows = await findCartVariants(db, variantIds);
  const byVariantId = new Map(rows.map((row) => [row.variant_id, row]));

  const items: CartValidatedItemDto[] = body.items.map((item) => {
    const row = byVariantId.get(item.variantId);

    // La variante existe pero pertenece a otro producto: el carrito esta corrupto.
    if (!row || row.product_id !== item.productId) {
      return {
        productId: item.productId,
        variantId: item.variantId,
        exists: false,
        available: false,
        productName: null,
        productSlug: null,
        sizeLabel: null,
        colorName: null,
        currentPriceCop: null,
        imageUrl: null,
      };
    }

    const exists = row.is_published && row.category_active;
    const available =
      exists &&
      computeVariantAvailable({
        isPublished: row.is_published,
        productSoldOut: row.product_sold_out,
        variantSoldOut: row.variant_sold_out,
      });

    return {
      productId: row.product_id,
      variantId: row.variant_id,
      exists,
      available,
      productName: row.product_name,
      productSlug: row.product_slug,
      sizeLabel: row.size_label,
      colorName: row.color_name,
      currentPriceCop: row.price_cop,
      imageUrl: row.thumb_key ? toPublicUrl(row.thumb_key) : null,
    };
  });

  return { items };
}
