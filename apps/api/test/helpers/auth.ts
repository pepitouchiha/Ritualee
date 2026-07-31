import type { Express } from 'express';
import request from 'supertest';

import { TEST_ADMIN } from '../setup.js';

export type AdminAgent = ReturnType<typeof request.agent>;

/**
 * Devuelve un agente de supertest con la cookie `rt_admin` ya puesta.
 * El usuario lo crea el seed base en cada test.
 */
export async function loginAsAdmin(app: Express): Promise<AdminAgent> {
  const agent = request.agent(app);
  const response = await agent
    .post('/api/v1/admin/auth/login')
    .send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password });

  if (response.status !== 200) {
    throw new Error(`El login de pruebas fallo con ${response.status}: ${response.text}`);
  }
  return agent;
}
