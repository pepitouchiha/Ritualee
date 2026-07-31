import type { Db } from '../../../db/pool.js';
import { buildSetClause } from '../../../lib/sql.js';

export interface InsertVariantInput {
  productId: string;
  sizeId: string;
  colorId: string;
  sku: string | null;
  isSoldOut: boolean;
  position: number;
}

export async function insertVariant(db: Db, input: InsertVariantInput): Promise<string> {
  const result = await db.query<{ id: string }>(
    `INSERT INTO product_variants (product_id, size_id, color_id, sku, is_sold_out, position)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [input.productId, input.sizeId, input.colorId, input.sku, input.isSoldOut, input.position],
  );
  const id = result.rows[0]?.id;
  if (!id) throw new Error('INSERT de variante sin fila devuelta');
  return id;
}

export interface UpdateVariantPatch {
  size_id?: string;
  color_id?: string;
  sku?: string | null;
  is_sold_out?: boolean;
  position?: number;
}

export async function updateVariant(
  db: Db,
  id: string,
  patch: UpdateVariantPatch,
): Promise<boolean> {
  const clause = buildSetClause(patch as Record<string, unknown>);
  if (clause.isEmpty) return true;

  const result = await db.query(
    `UPDATE product_variants SET ${clause.sql} WHERE id = $${clause.nextIndex}`,
    [...clause.values, id],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function deleteVariant(db: Db, id: string): Promise<boolean> {
  const result = await db.query('DELETE FROM product_variants WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function nextVariantPosition(db: Db, productId: string): Promise<number> {
  const result = await db.query<{ next: number | null }>(
    'SELECT max(position) + 1 AS next FROM product_variants WHERE product_id = $1',
    [productId],
  );
  return result.rows[0]?.next ?? 0;
}
