import { describe } from 'vitest';

import { pool } from '../../src/db/pool.js';

let availability: Promise<boolean> | null = null;

/**
 * ¿Hay Postgres escuchando y con la base de pruebas migrada?
 * Memoizado por proceso: se comprueba una sola vez.
 */
export function isDbAvailable(): Promise<boolean> {
  availability ??= pool
    .query('SELECT 1 FROM schema_migrations LIMIT 1')
    .then(() => true)
    .catch(() => false);
  return availability;
}

/**
 * `describe` que se salta la suite entera si no hay base de datos.
 * Asi los tests unitarios siguen corriendo sin Docker, y los de integracion
 * aparecen como SKIPPED en la salida (nunca como verdes falsos).
 */
export async function describeIfDb(): Promise<typeof describe> {
  return ((await isDbAvailable()) ? describe : describe.skip) as typeof describe;
}

export const ALL_TABLES = [
  'product_images',
  'product_variants',
  'products',
  'categories',
  'sizes',
  'colors',
  'admin_users',
] as const;

export async function truncateAll(): Promise<void> {
  await pool.query(`TRUNCATE ${ALL_TABLES.join(', ')} RESTART IDENTITY CASCADE`);
}
