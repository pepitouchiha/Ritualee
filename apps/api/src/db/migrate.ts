import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import type pg from 'pg';

import { closePool, pool } from './pool.js';

/** `apps/api/db/migrations`, tanto desde `src/` como desde `dist/`. */
export const MIGRATIONS_DIR = fileURLToPath(new URL('../../db/migrations', import.meta.url));

const CREATE_TABLE = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    version    text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )
`;

async function listMigrationFiles(): Promise<string[]> {
  const entries = await readdir(MIGRATIONS_DIR);
  return entries.filter((name) => name.endsWith('.sql')).sort((a, b) => a.localeCompare(b, 'en'));
}

/**
 * Aplica las migraciones pendientes, cada una en su propia transaccion.
 * Es idempotente: correrlo dos veces no duplica nada.
 * Devuelve las versiones aplicadas en esta ejecucion.
 */
export async function runMigrations(db: pg.Pool = pool): Promise<string[]> {
  await db.query(CREATE_TABLE);

  const applied = await db.query<{ version: string }>('SELECT version FROM schema_migrations');
  const alreadyApplied = new Set(applied.rows.map((row) => row.version));

  const files = await listMigrationFiles();
  const pending = files.filter((file) => !alreadyApplied.has(file));

  const executed: string[] = [];
  for (const file of pending) {
    const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
      await client.query('COMMIT');
      executed.push(file);
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw new Error(`Fallo la migracion ${file}: ${(error as Error).message}`, { cause: error });
    } finally {
      client.release();
    }
  }

  return executed;
}

const isDirectRun =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  try {
    const executed = await runMigrations();
    if (executed.length === 0) {
      console.log('Sin migraciones pendientes. La base de datos ya esta al dia.');
    } else {
      for (const version of executed) console.log(`Aplicada ${version}`);
      console.log(`${executed.length} migracion(es) aplicada(s).`);
    }
  } catch (error) {
    console.error(`No se pudieron aplicar las migraciones: ${(error as Error).message}`);
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}
