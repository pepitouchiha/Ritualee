import { SignJWT } from 'jose';
import request from 'supertest';
import { beforeEach, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { pool } from '../../src/db/pool.js';
import { ADMIN_COOKIE_NAME } from '../../src/modules/auth/auth.cookie.js';
import { loginRateLimit } from '../../src/modules/auth/auth.routes.js';
import { describeIfDb } from '../helpers/db.js';
import { loginAsAdmin } from '../helpers/auth.js';
import { TEST_ADMIN } from '../setup.js';

const describeDb = await describeIfDb();
const app = createApp();

beforeEach(() => {
  loginRateLimit.reset();
});

describeDb('POST /api/v1/admin/auth/login', () => {
  it('devuelve el usuario y una cookie httpOnly', async () => {
    const response = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      email: TEST_ADMIN.email,
      displayName: TEST_ADMIN.displayName,
    });
    expect(response.body.passwordHash).toBeUndefined();

    const cookies = response.headers['set-cookie'] as unknown as string[];
    const session = cookies.find((cookie) => cookie.startsWith(`${ADMIN_COOKIE_NAME}=`));
    expect(session).toBeDefined();
    expect(session).toContain('HttpOnly');
    expect(session).toContain('SameSite=Strict');
    expect(session).toContain('Path=/api/v1/admin');
  });

  it('actualiza last_login_at', async () => {
    await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password });

    const result = await pool.query<{ last_login_at: Date | null }>(
      'SELECT last_login_at FROM admin_users WHERE lower(email) = lower($1)',
      [TEST_ADMIN.email],
    );
    expect(result.rows[0]?.last_login_at).not.toBeNull();
  });

  it('la contrasena incorrecta y el usuario inexistente dan el MISMO 401', async () => {
    const malaClave = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ email: TEST_ADMIN.email, password: 'clave-equivocada' });

    const noExiste = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'nadie@ritualee.co', password: 'clave-equivocada' });

    expect(malaClave.status).toBe(401);
    expect(noExiste.status).toBe(401);
    expect(malaClave.body).toEqual(noExiste.body);
    expect(malaClave.body.error.code).toBe('UNAUTHORIZED');
    expect(malaClave.body.error.message).toBe('Credenciales inválidas');
  });

  it('valida el body', async () => {
    const response = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'no-es-email', password: '' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('corta al intento 11 con 429 RATE_LIMITED', async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/api/v1/admin/auth/login')
        .send({ email: TEST_ADMIN.email, password: 'mala' });
      expect(response.status).toBe(401);
    }

    const blocked = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ email: TEST_ADMIN.email, password: 'mala' });

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });
});

describeDb('sesion del panel', () => {
  it('me sin cookie devuelve 401', async () => {
    const response = await request(app).get('/api/v1/admin/auth/me');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('me con cookie valida devuelve el usuario, y tras logout vuelve a 401', async () => {
    const agent = await loginAsAdmin(app);

    const me = await agent.get('/api/v1/admin/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.email).toBe(TEST_ADMIN.email);

    const logout = await agent.post('/api/v1/admin/auth/logout');
    expect(logout.status).toBe(204);

    const afterLogout = await agent.get('/api/v1/admin/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('un token expirado devuelve 401', async () => {
    const secret = new TextEncoder().encode(env.JWT_SECRET);
    const expired = await new SignJWT({ email: TEST_ADMIN.email })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('00000000-0000-4000-8000-000000000000')
      .setIssuedAt(Math.floor(Date.now() / 1000) - 7200)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 3600)
      .sign(secret);

    const response = await request(app)
      .get('/api/v1/admin/auth/me')
      .set('Cookie', [`${ADMIN_COOKIE_NAME}=${expired}`]);

    expect(response.status).toBe(401);
  });

  it('un token firmado con otro secreto devuelve 401', async () => {
    const otherSecret = new TextEncoder().encode('otro-secreto-de-mas-de-32-caracteres-aqui');
    const token = await new SignJWT({ email: TEST_ADMIN.email })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('00000000-0000-4000-8000-000000000000')
      .setExpirationTime('1h')
      .sign(otherSecret);

    const response = await request(app)
      .get('/api/v1/admin/auth/me')
      .set('Cookie', [`${ADMIN_COOKIE_NAME}=${token}`]);

    expect(response.status).toBe(401);
  });
});

describeDb('todas las rutas de administracion exigen sesion', () => {
  const rutas: Array<[string, string]> = [
    ['get', '/api/v1/admin/categories'],
    ['post', '/api/v1/admin/categories'],
    ['get', '/api/v1/admin/colors'],
    ['get', '/api/v1/admin/sizes'],
    ['get', '/api/v1/admin/products'],
    ['post', '/api/v1/admin/products'],
  ];

  it.each(rutas)('%s %s sin cookie -> 401', async (method, path) => {
    const response = await (method === 'get'
      ? request(app).get(path)
      : request(app).post(path).send({}));

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
