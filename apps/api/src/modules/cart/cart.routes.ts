import { Router } from 'express';

import { postCartValidate } from './cart.controller.js';

export const cartRouter: Router = Router();

// POST solo para poder enviar la lista de items en el body; no persiste nada.
cartRouter.post('/validate', postCartValidate);
