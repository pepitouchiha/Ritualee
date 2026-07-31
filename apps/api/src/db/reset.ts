import { pathToFileURL } from 'node:url';

import { env } from '../config/env.js';
import { runMigrations } from './migrate.js';
import { closePool, pool } from './pool.js';
import { DEMO_PRODUCTS, seedBase, seedDemo } from './seed.js';

/**
 * Borra el esquema publico completo y lo reconstruye: migraciones + seed.
 * Destructivo a proposito. Se niega a correr con NODE_ENV=production.
 */
export async function resetDatabase(options: { demo?: boolean } = {}): Promise<void> {
  if (env.isProduction) {
    throw new Error('db:reset esta deshabilitado con NODE_ENV=production');
  }

  await pool.query('DROP SCHEMA public CASCADE');
  await pool.query('CREATE SCHEMA public');
  await runMigrations(pool);

  await seedBase(pool, {
    admin:
      env.ADMIN_EMAIL && env.ADMIN_PASSWORD
        ? { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }
        : undefined,
  });

  if (options.demo) await seedDemo(pool);
}

const isDirectRun =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const withDemo = process.argv.includes('--demo');
  try {
    await resetDatabase({ demo: withDemo });
    console.log('Base de datos reconstruida: esquema borrado, migraciones y seed aplicados.');
    if (withDemo) console.log(`Incluye ${DEMO_PRODUCTS.length} productos de demo.`);
  } catch (error) {
    console.error(`Fallo el reset: ${(error as Error).message}`);
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}
