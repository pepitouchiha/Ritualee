import { mkdir } from 'node:fs/promises';

import { createApp } from './app.js';
import { env } from './config/env.js';
import { checkDbConnection, registerPoolShutdown } from './db/pool.js';
import { logger } from './lib/logger.js';

async function main(): Promise<void> {
  await mkdir(env.uploadDir, { recursive: true });

  const app = createApp();
  const server = app.listen(env.API_PORT, () => {
    logger.info('API de Ritualee escuchando', {
      port: env.API_PORT,
      env: env.NODE_ENV,
      publicBaseUrl: env.PUBLIC_BASE_URL,
    });
  });

  registerPoolShutdown();
  process.once('SIGTERM', () => server.close());
  process.once('SIGINT', () => server.close());

  if (!(await checkDbConnection())) {
    logger.warn('La API arrancó pero la base de datos no responde. ¿Corriste `npm run db:up`?');
  }
}

main().catch((error: unknown) => {
  logger.error('No se pudo arrancar la API', { error });
  process.exitCode = 1;
});
