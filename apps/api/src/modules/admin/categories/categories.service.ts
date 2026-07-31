import type { CategoryDto } from '@ritualee/shared';

import type { Db } from '../../../db/pool.js';
import {
  categoryNotEmpty,
  incompatibleSizeGroup,
  notFound,
  validation,
} from '../../../lib/errors.js';
import { isValidSlug, slugify } from '../../../lib/slug.js';
import { mapCategory } from '../../catalog/catalog.mapper.js';
import { findCategories, findCategoryById } from '../../catalog/catalog.repository.js';
import { findIncompatibleVariantsForCategory } from '../size-group.js';
import type { UpdateCategoryPatch } from './categories.repository.js';
import {
  countProductsInCategory,
  deleteCategory,
  insertCategory,
  updateCategory,
} from './categories.repository.js';
import type { CreateCategoryBody, UpdateCategoryBody } from './categories.schemas.js';

function resolveSlug(explicit: string | undefined, name: string): string {
  const slug = explicit ?? slugify(name);
  if (!isValidSlug(slug)) {
    throw validation('No pudimos generar un slug válido a partir del nombre', [
      { path: 'slug', message: 'Escribe un slug con minúsculas, números y guiones' },
    ]);
  }
  return slug;
}

async function requireCategory(db: Db, id: string): Promise<CategoryDto> {
  const row = await findCategoryById(db, id);
  if (!row) throw notFound('Esa categoría no existe');
  return mapCategory(row);
}

/** Incluye las inactivas: es la vista del panel. */
export async function listAdminCategories(db: Db): Promise<CategoryDto[]> {
  const rows = await findCategories(db, { onlyActive: false });
  return rows.map(mapCategory);
}

export async function createCategory(db: Db, input: CreateCategoryBody): Promise<CategoryDto> {
  const id = await insertCategory(db, {
    slug: resolveSlug(input.slug, input.name),
    name: input.name,
    description: input.description ?? null,
    sizeGroup: input.sizeGroup,
    position: input.position ?? 0,
    isActive: input.isActive ?? true,
  });
  return requireCategory(db, id);
}

export async function patchCategory(
  db: Db,
  id: string,
  input: UpdateCategoryBody,
): Promise<CategoryDto> {
  const current = await requireCategory(db, id);

  // D9: cambiar el tallaje de una categoria con variantes incompatibles se bloquea.
  if (input.sizeGroup && input.sizeGroup !== current.sizeGroup) {
    const conflicts = await findIncompatibleVariantsForCategory(db, id, input.sizeGroup);
    if (conflicts.length > 0) {
      throw incompatibleSizeGroup(
        `Hay ${conflicts.length} variante(s) con tallas que no aplican al nuevo tipo de tallaje. Ajústalas o elimínalas primero.`,
        conflicts,
      );
    }
  }

  const patch: UpdateCategoryPatch = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.slug !== undefined || input.name !== undefined) {
    if (input.slug !== undefined) patch.slug = resolveSlug(input.slug, input.name ?? current.name);
  }
  if (input.description !== undefined) patch.description = input.description;
  if (input.sizeGroup !== undefined) patch.size_group = input.sizeGroup;
  if (input.position !== undefined) patch.position = input.position;
  if (input.isActive !== undefined) patch.is_active = input.isActive;

  const updated = await updateCategory(db, id, patch);
  if (!updated) throw notFound('Esa categoría no existe');

  return requireCategory(db, id);
}

export async function removeCategory(db: Db, id: string): Promise<void> {
  await requireCategory(db, id);

  const products = await countProductsInCategory(db, id);
  if (products > 0) {
    throw categoryNotEmpty(
      `Esta categoría tiene ${products} producto(s). Muévelos o elimínalos primero.`,
    );
  }

  const deleted = await deleteCategory(db, id);
  if (!deleted) throw notFound('Esa categoría no existe');
}
