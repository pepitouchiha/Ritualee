import { z } from 'zod';

import { SLUG_PATTERN } from '../../../lib/slug.js';

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(SLUG_PATTERN, 'El slug solo admite minúsculas, números y guiones');

export const uuidParamSchema = z.object({ id: z.string().uuid('Identificador inválido') });

/** `sizeGroup` no admite 'unica': es un grupo transversal, no asignable (D9). */
export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(80, 'Máximo 80 caracteres'),
  slug: slugSchema.optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  sizeGroup: z.enum(['ropa', 'calzado'], {
    required_error: 'Elige el tipo de tallaje de la categoría',
    invalid_type_error: 'El tipo de tallaje debe ser "ropa" o "calzado"',
  }),
  position: z.number().int().min(0).max(10_000).optional(),
  isActive: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'No enviaste ningún campo para actualizar',
  });

export type CreateCategoryBody = z.infer<typeof createCategorySchema>;
export type UpdateCategoryBody = z.infer<typeof updateCategorySchema>;
