import { z } from 'zod';

import { slugSchema } from '../categories/categories.schemas.js';

const nullableText = (max: number) => z.string().trim().max(max).nullable().optional();

export const createProductSchema = z.object({
  categoryId: z.string().uuid('Elige una categoría válida'),
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(120, 'Máximo 120 caracteres'),
  slug: slugSchema.max(140).optional(),
  shortDescription: nullableText(200),
  description: nullableText(5000),
  composition: nullableText(500),
  careInstructions: nullableText(1000),
  priceCop: z
    .number({
      required_error: 'El precio es obligatorio',
      invalid_type_error: 'El precio debe ser un número',
    })
    .int('El precio no admite decimales')
    .min(0, 'El precio no puede ser negativo')
    .max(2_147_483_647),
  isPublished: z.boolean().optional(),
  isSoldOut: z.boolean().optional(),
  position: z.number().int().min(0).max(10_000).optional(),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'No enviaste ningún campo para actualizar',
  });

export const soldOutSchema = z.object({
  isSoldOut: z.boolean({ required_error: 'isSoldOut es obligatorio' }),
});

export const adminProductListQuerySchema = z.object({
  q: z.string().trim().min(1).max(80).optional(),
  categoryId: z.string().uuid('categoryId debe ser un uuid').optional(),
  estado: z.enum(['todos', 'publicados', 'borradores', 'agotados']).default('todos'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateProductBody = z.infer<typeof createProductSchema>;
export type UpdateProductBody = z.infer<typeof updateProductSchema>;
export type AdminProductListQuery = z.infer<typeof adminProductListQuerySchema>;
