import { beforeEach } from 'vitest';

import { pool } from '../src/db/pool.js';
import { seedBase } from '../src/db/seed.js';
import { isDbAvailable, truncateAll } from './helpers/db.js';

/** Credenciales del admin que crea el seed en cada test. */
export const TEST_ADMIN = {
  email: 'admin@test.ritualee.co',
  password: 'clave-de-prueba-123',
  displayName: 'Administradora de pruebas',
};

beforeEach(async () => {
  if (!(await isDbAvailable())) return;
  await truncateAll();
  await seedBase(pool, { admin: TEST_ADMIN });
});
