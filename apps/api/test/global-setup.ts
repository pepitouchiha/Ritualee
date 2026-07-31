import pg from 'pg';

import { env } from '../src/config/env.js';
import { runMigrations } from '../src/db/migrate.js';
import { closePool, pool } from '../src/db/pool.js';

/**
 * Crea `ritualee_test` si no existe y aplica las migraciones una sola vez.
 * Si Postgres no responde, avisa y deja que las suites de integracion se
 * salten solas (los tests unitarios no necesitan base de datos).
 */
export default async function setup(): Promise<void> {
  const url = new URL(env.databaseUrl);
  const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ''));

  const adminUrl = new URL(url.toString());
  adminUrl.pathname = '/postgres';

  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  try {
    await admin.connect();
  } catch {
    console.warn(
      `\n[vitest] No hay PostgreSQL en ${url.host}. Las suites de integracion se saltaran.\n` +
        '         Levanta la base con `npm run db:up` para ejecutarlas.\n',
    );
    return;
  }

  try {
    const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      databaseName,
    ]);
    if (exists.rowCount === 0) {
      // `databaseName` sale de la configuracion, no de input externo.
      await admin.query(`CREATE DATABASE "${databaseName.replace(/"/g, '')}"`);
    }
  } finally {
    await admin.end();
  }

  await runMigrations(pool);
  await closePool();
}
