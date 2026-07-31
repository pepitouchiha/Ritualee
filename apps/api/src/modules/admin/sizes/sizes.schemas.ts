import { z } from 'zod';

export const sizeGroupSchema = z.enum(['ropa', 'calzado', 'unica'], {
  required_error: 'Elige el grupo de la talla',
  invalid_type_error: 'El grupo debe ser "ropa", "calzado" o "unica"',
});

export const createSizeSchema = z.object({
  code: z.string().trim().min(1, 'El código es obligatorio').max(10, 'Máximo 10 caracteres'),
  label: z.string().trim().min(1, 'La etiqueta es obligatoria').max(60),
  sizeGroup: sizeGroupSchema,
  position: z.number().int().min(0).max(10_000).optional(),
});

export const updateSizeSchema = createSizeSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'No enviaste ningún campo para actualizar',
  });

export const sizeListQuerySchema = z
  .object({
    group: sizeGroupSchema.optional(),
    forCategory: z.string().uuid('forCategory debe ser un uuid').optional(),
  })
  .refine((value) => !(value.group && value.forCategory), {
    message: 'Usa "group" o "forCategory", no ambos',
  });

export type CreateSizeBody = z.infer<typeof createSizeSchema>;
export type UpdateSizeBody = z.infer<typeof updateSizeSchema>;
export type SizeListQuery = z.infer<typeof sizeListQuerySchema>;
