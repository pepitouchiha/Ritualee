import type { SizeGroup } from '@ritualee/shared';

import type { Db } from '../../../db/pool.js';
import { buildSetClause } from '../../../lib/sql.js';
import type { SizeRow } from '../../catalog/catalog.repository.js';

const COLUMNS = 'id, code, label, size_group, position';
const ORDER = 'ORDER BY size_group, position, code';

export async function findSizes(db: Db, groups?: SizeGroup[]): Promise<SizeRow[]> {
  if (groups && groups.length > 0) {
    const result = await db.query<SizeRow>(
      `SELECT ${COLUMNS} FROM sizes WHERE size_group = ANY($1::text[]) ${ORDER}`,
      [groups],
    );
    return result.rows;
  }
  const result = await db.query<SizeRow>(`SELECT ${COLUMNS} FROM sizes ${ORDER}`);
  return result.rows;
}

export async function findSizeById(db: Db, id: string): Promise<SizeRow | null> {
  const result = await db.query<SizeRow>(`SELECT ${COLUMNS} FROM sizes WHERE id = $1`, [id]);
  return result.rows[0] ?? null;
}

export interface InsertSizeInput {
  code: string;
  label: string;
  sizeGroup: SizeGroup;
  position: number;
}

export async function insertSize(db: Db, input: InsertSizeInput): Promise<SizeRow> {
  const result = await db.query<SizeRow>(
    `INSERT INTO sizes (code, label, size_group, position)
     VALUES ($1, $2, $3, $4)
     RETURNING ${COLUMNS}`,
    [input.code, input.label, input.sizeGroup, input.position],
  );
  const row = result.rows[0];
  if (!row) throw new Error('INSERT de talla sin fila devuelta');
  return row;
}

export interface UpdateSizePatch {
  code?: string;
  label?: string;
  size_group?: SizeGroup;
  position?: number;
}

export async function updateSize(
  db: Db,
  id: string,
  patch: UpdateSizePatch,
): Promise<SizeRow | null> {
  const clause = buildSetClause(patch as Record<string, unknown>);
  if (clause.isEmpty) return findSizeById(db, id);

  const result = await db.query<SizeRow>(
    `UPDATE sizes SET ${clause.sql} WHERE id = $${clause.nextIndex} RETURNING ${COLUMNS}`,
    [...clause.values, id],
  );
  return result.rows[0] ?? null;
}

export async function deleteSize(db: Db, id: string): Promise<boolean> {
  const result = await db.query('DELETE FROM sizes WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function countVariantsUsingSize(db: Db, id: string): Promise<number> {
  const result = await db.query<{ total: string }>(
    'SELECT count(*) AS total FROM product_variants WHERE size_id = $1',
    [id],
  );
  return Number.parseInt(result.rows[0]?.total ?? '0', 10);
}
