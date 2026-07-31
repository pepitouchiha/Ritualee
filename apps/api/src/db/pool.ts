import pg from 'pg';

import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';

/**
 * Superficie minima que necesitan los repositorios.
 * La cumplen `pg.Pool` y `pg.PoolClient`, asi que una funcion de repositorio
 * sirve igual dentro o fuera de una transaccion (y es facil de espiar en tests).
 */
export interface Db {
  query<R extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<pg.QueryResult<R>>;
}

export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  application_name: 'ritualee-api',
  // En tests deja que el proceso termine cuando no hay clientes ocupados.
  allowExitOnIdle: env.isTest,
});

pool.on('error', (error) => {
  // Un cliente inactivo se cayo: no debe tumbar el proceso.
  logger.error('Error inesperado en un cliente inactivo del pool', { error });
});

/** Ejecuta `fn` dentro de una transaccion y hace rollback ante cualquier error. */
export async function withTransaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      logger.error('Fallo el ROLLBACK', { error: rollbackError });
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function checkDbConnection(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (error) {
    logger.error('La base de datos no responde', { error });
    return false;
  }
}

let closing = false;

export async function closePool(): Promise<void> {
  if (closing) return;
  closing = true;
  await pool.end();
}

export function registerPoolShutdown(): void {
  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.once(signal, () => {
      void closePool().finally(() => {
        process.exit(0);
      });
    });
  }
}
