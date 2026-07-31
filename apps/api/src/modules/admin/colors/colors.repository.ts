import type { Db } from '../../../db/pool.js';
import { buildSetClause } from '../../../lib/sql.js';
import type { ColorRow } from '../../catalog/catalog.repository.js';

const COLUMNS = 'id, slug, name, hex, hex_secondary, position';

export async function findColors(db: Db): Promise<ColorRow[]> {
  const result = await db.query<ColorRow>(`SELECT ${COLUMNS} FROM colors ORDER BY position, name`);
  return result.rows;
}

export async function findColorById(db: Db, id: string): Promise<ColorRow | null> {
  const result = await db.query<ColorRow>(`SELECT ${COLUMNS} FROM colors WHERE id = $1`, [id]);
  return result.rows[0] ?? null;
}

export interface InsertColorInput {
  slug: string;
  name: string;
  hex: string;
  hexSecondary: string | null;
  position: number;
}

export async function insertColor(db: Db, input: InsertColorInput): Promise<ColorRow> {
  const result = await db.query<ColorRow>(
    `INSERT INTO colors (slug, name, hex, hex_secondary, position)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${COLUMNS}`,
    [input.slug, input.name, input.hex, input.hexSecondary, input.position],
  );
  const row = result.rows[0];
  if (!row) throw new Error('INSERT de color sin fila devuelta');
  return row;
}

export interface UpdateColorPatch {
  slug?: string;
  name?: string;
  hex?: string;
  hex_secondary?: string | null;
  position?: number;
}

export async function updateColor(
  db: Db,
  id: string,
  patch: UpdateColorPatch,
): Promise<ColorRow | null> {
  const clause = buildSetClause(patch as Record<string, unknown>);
  if (clause.isEmpty) return findColorById(db, id);

  const result = await db.query<ColorRow>(
    `UPDATE colors SET ${clause.sql} WHERE id = $${clause.nextIndex} RETURNING ${COLUMNS}`,
    [...clause.values, id],
  );
  return result.rows[0] ?? null;
}

export async function deleteColor(db: Db, id: string): Promise<boolean> {
  const result = await db.query('DELETE FROM colors WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function countVariantsUsingColor(db: Db, id: string): Promise<number> {
  const result = await db.query<{ total: string }>(
    'SELECT count(*) AS total FROM product_variants WHERE color_id = $1',
    [id],
  );
  return Number.parseInt(result.rows[0]?.total ?? '0', 10);
}
