import type { Db } from '../../../db/pool.js';
import { buildSetClause } from '../../../lib/sql.js';

export interface InsertProductInput {
  categoryId: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  description: string | null;
  composition: string | null;
  careInstructions: string | null;
  priceCop: number;
  isPublished: boolean;
  isSoldOut: boolean;
  position: number;
}

export async function insertProduct(db: Db, input: InsertProductInput): Promise<string> {
  const result = await db.query<{ id: string }>(
    `INSERT INTO products (
       category_id, slug, name, short_description, description, composition,
       care_instructions, price_cop, is_published, is_sold_out, position
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id`,
    [
      input.categoryId,
      input.slug,
      input.name,
      input.shortDescription,
      input.description,
      input.composition,
      input.careInstructions,
      input.priceCop,
      input.isPublished,
      input.isSoldOut,
      input.position,
    ],
  );
  const id = result.rows[0]?.id;
  if (!id) throw new Error('INSERT de producto sin fila devuelta');
  return id;
}

export interface UpdateProductPatch {
  category_id?: string;
  slug?: string;
  name?: string;
  short_description?: string | null;
  description?: string | null;
  composition?: string | null;
  care_instructions?: string | null;
  price_cop?: number;
  is_published?: boolean;
  is_sold_out?: boolean;
  position?: number;
}

export async function updateProduct(
  db: Db,
  id: string,
  patch: UpdateProductPatch,
): Promise<boolean> {
  const clause = buildSetClause(patch as Record<string, unknown>);
  if (clause.isEmpty) return true;

  const result = await db.query(
    `UPDATE products SET ${clause.sql} WHERE id = $${clause.nextIndex}`,
    [...clause.values, id],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function deleteProduct(db: Db, id: string): Promise<boolean> {
  const result = await db.query('DELETE FROM products WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}

/** Claves en disco de las imagenes de un producto, para borrarlas tras el DELETE. */
export async function findStorageKeysByProduct(
  db: Db,
  productId: string,
): Promise<Array<{ storage_key: string; thumb_key: string }>> {
  const result = await db.query<{ storage_key: string; thumb_key: string }>(
    'SELECT storage_key, thumb_key FROM product_images WHERE product_id = $1',
    [productId],
  );
  return result.rows;
}
