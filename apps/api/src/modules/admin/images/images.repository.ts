import type { Db } from '../../../db/pool.js';
import { buildSetClause } from '../../../lib/sql.js';
import type { ImageRow } from '../../catalog/catalog.repository.js';

const COLUMNS =
  'id, product_id, color_id, storage_key, thumb_key, alt_text, width, height, position';

export interface InsertImageInput {
  productId: string;
  storageKey: string;
  thumbKey: string;
  width: number;
  height: number;
  position: number;
  altText: string;
}

export async function insertImage(db: Db, input: InsertImageInput): Promise<ImageRow> {
  const result = await db.query<ImageRow>(
    `INSERT INTO product_images
       (product_id, storage_key, thumb_key, width, height, position, alt_text)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${COLUMNS}`,
    [
      input.productId,
      input.storageKey,
      input.thumbKey,
      input.width,
      input.height,
      input.position,
      input.altText,
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('INSERT de imagen sin fila devuelta');
  return row;
}

export async function findImageById(db: Db, id: string): Promise<ImageRow | null> {
  const result = await db.query<ImageRow>(`SELECT ${COLUMNS} FROM product_images WHERE id = $1`, [
    id,
  ]);
  return result.rows[0] ?? null;
}

export async function findImagesByProduct(db: Db, productId: string): Promise<ImageRow[]> {
  const result = await db.query<ImageRow>(
    `SELECT ${COLUMNS} FROM product_images WHERE product_id = $1 ORDER BY position, created_at`,
    [productId],
  );
  return result.rows;
}

export interface UpdateImagePatch {
  alt_text?: string;
  position?: number;
  color_id?: string | null;
}

export async function updateImage(
  db: Db,
  id: string,
  patch: UpdateImagePatch,
): Promise<ImageRow | null> {
  const clause = buildSetClause(patch as Record<string, unknown>);
  if (clause.isEmpty) return findImageById(db, id);

  const result = await db.query<ImageRow>(
    `UPDATE product_images SET ${clause.sql} WHERE id = $${clause.nextIndex} RETURNING ${COLUMNS}`,
    [...clause.values, id],
  );
  return result.rows[0] ?? null;
}

export async function deleteImage(db: Db, id: string): Promise<boolean> {
  const result = await db.query('DELETE FROM product_images WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function nextImagePosition(db: Db, productId: string): Promise<number> {
  const result = await db.query<{ next: number | null }>(
    'SELECT max(position) + 1 AS next FROM product_images WHERE product_id = $1',
    [productId],
  );
  return result.rows[0]?.next ?? 0;
}
