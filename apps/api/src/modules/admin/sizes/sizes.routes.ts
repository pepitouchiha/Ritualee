import type { SizeDto, SizeGroup } from '@ritualee/shared';
import { Router } from 'express';

import type { Db } from '../../../db/pool.js';
import { pool } from '../../../db/pool.js';
import { conflict, incompatibleSizeGroup, notFound } from '../../../lib/errors.js';
import { mapSize } from '../../catalog/catalog.mapper.js';
import { findCategoryById } from '../../catalog/catalog.repository.js';
import { uuidParamSchema } from '../categories/categories.schemas.js';
import { findConflictsIfSizeGroupChanges } from '../size-group.js';
import type { UpdateSizePatch } from './sizes.repository.js';
import {
  countVariantsUsingSize,
  deleteSize,
  findSizeById,
  findSizes,
  insertSize,
  updateSize,
} from './sizes.repository.js';
import { createSizeSchema, sizeListQuerySchema, updateSizeSchema } from './sizes.schemas.js';

async function requireSize(db: Db, id: string): Promise<SizeDto> {
  const row = await findSizeById(db, id);
  if (!row) throw notFound('Esa talla no existe');
  return mapSize(row);
}

export const adminSizesRouter: Router = Router();

adminSizesRouter.get('/', async (req, res) => {
  const query = sizeListQuerySchema.parse(req.query);

  let groups: SizeGroup[] | undefined;
  if (query.group) {
    groups = [query.group];
  } else if (query.forCategory) {
    const category = await findCategoryById(pool, query.forCategory);
    if (!category) throw notFound('Esa categoría no existe');
    // D9: las del grupo de la categoria MAS las de talla unica.
    groups = [category.size_group, 'unica'];
  }

  const rows = await findSizes(pool, groups);
  res.status(200).json(rows.map(mapSize));
});

adminSizesRouter.post('/', async (req, res) => {
  const body = createSizeSchema.parse(req.body);
  const row = await insertSize(pool, {
    code: body.code,
    label: body.label,
    sizeGroup: body.sizeGroup,
    position: body.position ?? 0,
  });
  res.status(201).json(mapSize(row));
});

adminSizesRouter.patch('/:id', async (req, res) => {
  const { id } = uuidParamSchema.parse(req.params);
  const body = updateSizeSchema.parse(req.body);
  const current = await requireSize(pool, id);

  // D9: mover una talla de grupo no puede dejar variantes inconsistentes.
  if (body.sizeGroup && body.sizeGroup !== current.sizeGroup) {
    const conflicts = await findConflictsIfSizeGroupChanges(pool, id, body.sizeGroup);
    if (conflicts.length > 0) {
      throw incompatibleSizeGroup(
        `La talla “${current.code}” está en uso por ${conflicts.length} variante(s) de categorías con otro tipo de tallaje. Ajústalas o elimínalas primero.`,
        conflicts,
      );
    }
  }

  const patch: UpdateSizePatch = {};
  if (body.code !== undefined) patch.code = body.code;
  if (body.label !== undefined) patch.label = body.label;
  if (body.sizeGroup !== undefined) patch.size_group = body.sizeGroup;
  if (body.position !== undefined) patch.position = body.position;

  const row = await updateSize(pool, id, patch);
  if (!row) throw notFound('Esa talla no existe');
  res.status(200).json(mapSize(row));
});

adminSizesRouter.delete('/:id', async (req, res) => {
  const { id } = uuidParamSchema.parse(req.params);
  await requireSize(pool, id);

  const inUse = await countVariantsUsingSize(pool, id);
  if (inUse > 0) throw conflict('Hay productos usando esta talla');

  const deleted = await deleteSize(pool, id);
  if (!deleted) throw notFound('Esa talla no existe');
  res.status(204).end();
});
