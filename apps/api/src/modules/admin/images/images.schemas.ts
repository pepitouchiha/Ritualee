import { z } from 'zod';

export const updateImageSchema = z
  .object({
    alt: z.string().trim().max(300).optional(),
    position: z.number().int().min(0).max(10_000).optional(),
    colorId: z.string().uuid('colorId debe ser un uuid').nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'No enviaste ningún campo para actualizar',
  });

export const reorderImagesSchema = z.object({
  imageIds: z
    .array(z.string().uuid('Cada id debe ser un uuid'))
    .min(1, 'Envía el orden completo de las imágenes'),
});

export const imageParamsSchema = z.object({
  imageId: z.string().uuid('Identificador inválido'),
});

export type UpdateImageBody = z.infer<typeof updateImageSchema>;
export type ReorderImagesBody = z.infer<typeof reorderImagesSchema>;
