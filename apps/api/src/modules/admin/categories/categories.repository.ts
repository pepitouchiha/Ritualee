import type { CategorySizeGroup } from '@ritualee/shared';

import type { Db } from '../../../db/pool.js';
import { buildSetClause } from '../../../lib/sql.js';

export interface InsertCategoryInput {
  slug: string;
  name: string;
  description: string | null;
  sizeGroup: CategorySizeGroup;
  position: number;
  isActive: boolean;
}

export async function insertCategory(db: Db, input: InsertCategoryInput): Promise<string> {
  const result = await db.query<{ id: string }>(
    `INSERT INTO categories (slug, name, description, size_group, position, is_active)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [input.slug, input.name, input.description, input.sizeGroup, input.position, input.isActive],
  );
  const id = result.rows[0]?.id;
  if (!id) throw new Error('INSERT de categoria sin fila devuelta');
  return id;
}

export interface UpdateCategoryPatch {
  slug?: string;
  name?: string;
  description?: string | null;
  size_group?: CategorySizeGroup;
  position?: number;
  is_active?: boolean;
}

/** Devuelve `false` si la categoria no existe. */
export async function updateCategory(
  db: Db,
  id: string,
  patch: UpdateCategoryPatch,
): Promise<boolean> {
  const clause = buildSetClause(patch as Record<string, unknown>);
  if (clause.isEmpty) return true;

  const result = await db.query(
    `UPDATE categories SET ${clause.sql} WHERE id = $${clause.nextIndex}`,
    [...clause.values, id],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function deleteCategory(db: Db, id: string): Promise<boolean> {
  const result = await db.query('DELETE FROM categories WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function countProductsInCategory(db: Db, id: string): Promise<number> {
  const result = await db.query<{ total: string }>(
    'SELECT count(*) AS total FROM products WHERE category_id = $1',
    [id],
  );
  return Number.parseInt(result.rows[0]?.total ?? '0', 10);
}
