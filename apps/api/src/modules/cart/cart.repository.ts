import type { Db } from '../../db/pool.js';

export type CartVariantRow = {
  variant_id: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  price_cop: number;
  is_published: boolean;
  category_active: boolean;
  product_sold_out: boolean;
  variant_sold_out: boolean;
  size_label: string;
  color_name: string;
  thumb_key: string | null;
};

/**
 * Resuelve todas las variantes del carrito en UNA sola consulta.
 * Es solo lectura: `POST /cart/validate` no escribe nada (D2).
 */
export async function findCartVariants(db: Db, variantIds: string[]): Promise<CartVariantRow[]> {
  if (variantIds.length === 0) return [];

  const result = await db.query<CartVariantRow>(
    `SELECT
       v.id                AS variant_id,
       p.id                AS product_id,
       p.slug              AS product_slug,
       p.name              AS product_name,
       p.price_cop         AS price_cop,
       p.is_published      AS is_published,
       cat.is_active       AS category_active,
       p.is_sold_out       AS product_sold_out,
       v.is_sold_out       AS variant_sold_out,
       s.label             AS size_label,
       col.name            AS color_name,
       img.thumb_key       AS thumb_key
     FROM product_variants v
     JOIN products p    ON p.id = v.product_id
     JOIN categories cat ON cat.id = p.category_id
     JOIN sizes s       ON s.id = v.size_id
     JOIN colors col    ON col.id = v.color_id
     LEFT JOIN LATERAL (
       SELECT i.thumb_key
       FROM product_images i
       WHERE i.product_id = p.id
       ORDER BY i.position, i.created_at
       LIMIT 1
     ) img ON true
     WHERE v.id = ANY($1::uuid[])`,
    [variantIds],
  );

  return result.rows;
}
