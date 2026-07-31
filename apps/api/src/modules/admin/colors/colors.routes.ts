import type { ColorDto } from '@ritualee/shared';
import { Router } from 'express';

import type { Db } from '../../../db/pool.js';
import { pool } from '../../../db/pool.js';
import { conflict, notFound, validation } from '../../../lib/errors.js';
import { isValidSlug, slugify } from '../../../lib/slug.js';
import { mapColor } from '../../catalog/catalog.mapper.js';
import { uuidParamSchema } from '../categories/categories.schemas.js';
import type { UpdateColorPatch } from './colors.repository.js';
import {
  countVariantsUsingColor,
  deleteColor,
  findColorById,
  findColors,
  insertColor,
  updateColor,
} from './colors.repository.js';
import { createColorSchema, updateColorSchema } from './colors.schemas.js';

function resolveSlug(explicit: string | undefined, name: string): string {
  const slug = explicit ?? slugify(name);
  if (!isValidSlug(slug)) {
    throw validation('No pudimos generar un slug válido a partir del nombre', [
      { path: 'slug', message: 'Escribe un slug con minúsculas, números y guiones' },
    ]);
  }
  return slug;
}

async function requireColor(db: Db, id: string): Promise<ColorDto> {
  const row = await findColorById(db, id);
  if (!row) throw notFound('Ese color no existe');
  return mapColor(row);
}

export const adminColorsRouter: Router = Router();

adminColorsRouter.get('/', async (_req, res) => {
  const rows = await findColors(pool);
  res.status(200).json(rows.map(mapColor));
});

adminColorsRouter.post('/', async (req, res) => {
  const body = createColorSchema.parse(req.body);
  const row = await insertColor(pool, {
    slug: resolveSlug(body.slug, body.name),
    name: body.name,
    hex: body.hex.toLowerCase(),
    hexSecondary: body.hexSecondary?.toLowerCase() ?? null,
    position: body.position ?? 0,
  });
  res.status(201).json(mapColor(row));
});

adminColorsRouter.patch('/:id', async (req, res) => {
  const { id } = uuidParamSchema.parse(req.params);
  const body = updateColorSchema.parse(req.body);
  const current = await requireColor(pool, id);

  const patch: UpdateColorPatch = {};
  if (body.name !== undefined) patch.name = body.name;
  if (body.slug !== undefined) patch.slug = resolveSlug(body.slug, body.name ?? current.name);
  if (body.hex !== undefined) patch.hex = body.hex.toLowerCase();
  if (body.hexSecondary !== undefined) {
    patch.hex_secondary = body.hexSecondary === null ? null : body.hexSecondary.toLowerCase();
  }
  if (body.position !== undefined) patch.position = body.position;

  const row = await updateColor(pool, id, patch);
  if (!row) throw notFound('Ese color no existe');
  res.status(200).json(mapColor(row));
});

adminColorsRouter.delete('/:id', async (req, res) => {
  const { id } = uuidParamSchema.parse(req.params);
  await requireColor(pool, id);

  const inUse = await countVariantsUsingColor(pool, id);
  if (inUse > 0) throw conflict('Hay productos usando este color');

  const deleted = await deleteColor(pool, id);
  if (!deleted) throw notFound('Ese color no existe');
  res.status(204).end();
});
