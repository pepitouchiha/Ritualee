import { z } from 'zod';

const booleanish = z
  .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
  .transform((value) => value === true || value === 'true' || value === '1');

export const productSortSchema = z
  .enum(['destacados', 'recientes', 'precio_asc', 'precio_desc', 'nombre'])
  .default('destacados');

export const productListQuerySchema = z.object({
  category: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug de categoría inválido')
    .optional(),
  q: z.string().trim().min(1).max(80).optional(),
  sort: productSortSchema,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
  soloDisponibles: booleanish.default(false),
});

export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export const productSlugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(140)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug inválido'),
});
