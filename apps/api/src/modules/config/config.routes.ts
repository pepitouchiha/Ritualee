import type { StoreConfigDto } from '@ritualee/shared';
import { Router } from 'express';

import { env } from '../../config/env.js';

/** Saludo por defecto del mensaje de WhatsApp (mismo texto que `DEFAULT_GREETING`). */
export const DEFAULT_GREETING = 'Hola, quiero comprar los siguientes productos:';

export const configRouter: Router = Router();

configRouter.get('/', (_req, res) => {
  const config: StoreConfigDto = {
    storeName: env.STORE_NAME,
    currency: 'COP',
    whatsappPhone: env.WHATSAPP_PHONE,
    whatsappGreeting: DEFAULT_GREETING,
  };
  res.status(200).json(config);
});
