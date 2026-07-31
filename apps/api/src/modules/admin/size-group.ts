import type { CategorySizeGroup, IncompatibleVariantDetail, SizeGroup } from '@ritualee/shared';
import { isSizeAllowedForCategory } from '@ritualee/shared';

import type { Db } from '../../db/pool.js';

type ConflictRow = {
  variant_id: string;
  size_code: string;
  size_label: string;
  size_group: SizeGroup;
  color_name: string;
};

const CONFLICT_SELECT = `
  SELECT v.id AS variant_id, s.code AS size_code, s.label AS size_label,
         s.size_group AS size_group, col.name AS color_name
  FROM product_variants v
  JOIN sizes s ON s.id = v.size_id
  JOIN colors col ON col.id = v.color_id
`;

function toDetails(
  rows: ConflictRow[],
  targetGroup: CategorySizeGroup,
): IncompatibleVariantDetail[] {
  return rows
    .filter((row) => !isSizeAllowedForCategory(row.size_group, targetGroup))
    .map((row) => ({
      variantId: row.variant_id,
      sizeCode: row.size_code,
      sizeLabel: row.size_label,
      sizeGroup: row.size_group,
      colorName: row.color_name,
    }));
}

/**
 * Variantes de un producto que no podrian existir si el producto pasara a una
 * categoria del grupo `targetGroup` (D9). Las de talla `unica` nunca lo son.
 */
export async function findIncompatibleVariantsForProduct(
  db: Db,
  productId: string,
  targetGroup: CategorySizeGroup,
): Promise<IncompatibleVariantDetail[]> {
  const result = await db.query<ConflictRow>(
    `${CONFLICT_SELECT} WHERE v.product_id = $1 ORDER BY s.position, s.code, col.position`,
    [productId],
  );
  return toDetails(result.rows, targetGroup);
}

/** Lo mismo, pero para todas las variantes de todos los productos de una categoria. */
export async function findIncompatibleVariantsForCategory(
  db: Db,
  categoryId: string,
  targetGroup: CategorySizeGroup,
): Promise<IncompatibleVariantDetail[]> {
  const result = await db.query<ConflictRow>(
    `${CONFLICT_SELECT}
     JOIN products p ON p.id = v.product_id
     WHERE p.category_id = $1
     ORDER BY s.position, s.code, col.position`,
    [categoryId],
  );
  return toDetails(result.rows, targetGroup);
}

type SizeUsageRow = ConflictRow & { category_size_group: CategorySizeGroup };

/**
 * Variantes que quedarian inconsistentes si la talla `sizeId` pasara al grupo
 * `targetGroup` (BE-14). Devuelve el detalle listo para el 409.
 */
export async function findConflictsIfSizeGroupChanges(
  db: Db,
  sizeId: string,
  targetGroup: SizeGroup,
): Promise<IncompatibleVariantDetail[]> {
  const result = await db.query<SizeUsageRow>(
    `SELECT v.id AS variant_id, s.code AS size_code, s.label AS size_label,
            s.size_group AS size_group, col.name AS color_name,
            c.size_group AS category_size_group
     FROM product_variants v
     JOIN sizes s ON s.id = v.size_id
     JOIN colors col ON col.id = v.color_id
     JOIN products p ON p.id = v.product_id
     JOIN categories c ON c.id = p.category_id
     WHERE v.size_id = $1
     ORDER BY s.position, s.code, col.position`,
    [sizeId],
  );

  return result.rows
    .filter((row) => !isSizeAllowedForCategory(targetGroup, row.category_size_group))
    .map((row) => ({
      variantId: row.variant_id,
      sizeCode: row.size_code,
      sizeLabel: row.size_label,
      sizeGroup: targetGroup,
      colorName: row.color_name,
    }));
}
