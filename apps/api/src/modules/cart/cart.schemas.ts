import { z } from 'zod';

export const cartValidateSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid('productId debe ser un uuid'),
        variantId: z.string().uuid('variantId debe ser un uuid'),
        qty: z.number().int().min(1).max(99),
      }),
    )
    .min(1, 'El carrito no puede estar vacío')
    .max(50, 'El carrito no puede tener más de 50 ítems'),
});

export type CartValidateBody = z.infer<typeof cartValidateSchema>;
