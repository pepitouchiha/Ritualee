import { z } from 'zod';

export const createVariantSchema = z.object({
  sizeId: z.string().uuid('Elige una talla válida'),
  colorId: z.string().uuid('Elige un color válido'),
  sku: z.string().trim().min(1).max(60).nullable().optional(),
  isSoldOut: z.boolean().optional(),
  position: z.number().int().min(0).max(10_000).optional(),
});

export const updateVariantSchema = createVariantSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'No enviaste ningún campo para actualizar',
  });

export const variantParamsSchema = z.object({
  variantId: z.string().uuid('Identificador inválido'),
});

export const productParamsSchema = z.object({
  productId: z.string().uuid('Identificador inválido'),
});

export type CreateVariantBody = z.infer<typeof createVariantSchema>;
export type UpdateVariantBody = z.infer<typeof updateVariantSchema>;
