import { Router } from 'express';

import { requireAdmin } from '../../http/require-admin.js';
import { authRouter } from '../auth/auth.routes.js';
import { adminCategoriesRouter } from './categories/categories.routes.js';
import { adminColorsRouter } from './colors/colors.routes.js';
import { adminImagesRouter, productImagesRouter } from './images/images.routes.js';
import { adminProductsRouter } from './products/products.routes.js';
import { adminSizesRouter } from './sizes/sizes.routes.js';
import { adminVariantsRouter, productVariantsRouter } from './variants/variants.routes.js';

export const adminRouter: Router = Router();

// `/admin/auth/*` gestiona su propia autenticacion (login y logout son publicos).
adminRouter.use('/auth', authRouter);

// Todo lo demas exige sesion.
adminRouter.use(requireAdmin);

// Las rutas anidadas van antes que `/products/:id` para que Express las case.
adminRouter.use('/products/:productId/variants', productVariantsRouter);
adminRouter.use('/products/:productId/images', productImagesRouter);
adminRouter.use('/products', adminProductsRouter);
adminRouter.use('/categories', adminCategoriesRouter);
adminRouter.use('/colors', adminColorsRouter);
adminRouter.use('/sizes', adminSizesRouter);
adminRouter.use('/variants', adminVariantsRouter);
adminRouter.use('/images', adminImagesRouter);
