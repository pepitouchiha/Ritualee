import { z } from 'zod';

import { slugSchema } from '../categories/categories.schemas.js';

/** Misma expresion que el CHECK de la base de datos. */
export const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

const hexSchema = z
  .string()
  .trim()
  .regex(HEX_PATTERN, 'El color debe ser un hexadecimal de 6 dígitos, por ejemplo #a25066');

export const createColorSchema = z.object({
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(60),
  slug: slugSchema.optional(),
  hex: hexSchema,
  hexSecondary: hexSchema.nullable().optional(),
  position: z.number().int().min(0).max(10_000).optional(),
});

export const updateColorSchema = createColorSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'No enviaste ningún campo para actualizar',
  });

export type CreateColorBody = z.infer<typeof createColorSchema>;
export type UpdateColorBody = z.infer<typeof updateColorSchema>;
