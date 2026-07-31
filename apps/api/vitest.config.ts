import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { config as loadEnvFile } from 'dotenv';
import { defineConfig } from 'vitest/config';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const rootEnvFile = path.join(repoRoot, '.env');
if (existsSync(rootEnvFile)) loadEnvFile({ path: rootEnvFile });

/** Valores por defecto para poder correr los tests unitarios sin `.env`. */
const FALLBACKS: Record<string, string> = {
  DATABASE_URL: 'postgres://ritualee:ritualee@localhost:5432/ritualee',
  DATABASE_URL_TEST: 'postgres://ritualee:ritualee@localhost:5432/ritualee_test',
  JWT_SECRET: 'secreto-solo-para-pruebas-con-mas-de-32-caracteres',
  WHATSAPP_PHONE: '573001234567',
  PUBLIC_BASE_URL: 'http://localhost:3000',
  CORS_ORIGIN: 'http://localhost:5173',
  UPLOAD_DIR: './uploads-test',
  STORE_NAME: 'Ritualeé',
};

const testEnv: Record<string, string> = { NODE_ENV: 'test' };
for (const [key, value] of Object.entries(FALLBACKS)) {
  testEnv[key] = process.env[key] ?? value;
}

// `test.env` solo llega a los workers; `globalSetup` corre en este proceso,
// asi que tambien necesita las variables.
process.env['NODE_ENV'] = 'test';
for (const [key, value] of Object.entries(testEnv)) {
  process.env[key] ??= value;
}

export default defineConfig({
  test: {
    include: ['test/**/*.spec.ts'],
    globalSetup: ['test/global-setup.ts'],
    setupFiles: ['test/setup.ts'],
    env: testEnv,
    // Una sola base de datos compartida: los tests no pueden correr en paralelo.
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
    teardownTimeout: 20_000,
  },
});
