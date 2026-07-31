import { describe, expect, it } from 'vitest';

import { EnvError, PLACEHOLDER_WHATSAPP_PHONE, parseEnv } from '../../src/config/env.js';

const VALID: NodeJS.ProcessEnv = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgres://ritualee:secreta@localhost:5432/ritualee',
  JWT_SECRET: 'un-secreto-de-mas-de-treinta-y-dos-caracteres',
  WHATSAPP_PHONE: '573001234567',
};

describe('parseEnv', () => {
  it('acepta la configuracion minima y aplica los defaults', () => {
    const env = parseEnv(VALID);
    expect(env.API_PORT).toBe(3000);
    expect(env.CORS_ORIGIN).toBe('http://localhost:5173');
    expect(env.MAX_UPLOAD_MB).toBe(8);
    expect(env.COOKIE_SECURE).toBe(false);
    expect(env.corsOrigins).toEqual(['http://localhost:5173']);
    expect(env.isProduction).toBe(false);
  });

  it('sin configuracion, lista todas las variables que faltan', () => {
    let thrown: unknown;
    try {
      parseEnv({});
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(EnvError);
    const message = (thrown as EnvError).message;
    expect(message).toContain('DATABASE_URL');
    expect(message).toContain('JWT_SECRET');
    expect(message).toContain('WHATSAPP_PHONE');
    expect(message).toContain('.env.example');
  });

  it('exige al menos 32 caracteres en JWT_SECRET', () => {
    expect(() => parseEnv({ ...VALID, JWT_SECRET: 'corto' })).toThrow(/al menos 32 caracteres/);
  });

  it.each(['+573001234567', '57 300 123 4567', '0573001234567', 'abc', '12345'])(
    'rechaza WHATSAPP_PHONE inválido: %j',
    (phone) => {
      expect(() => parseEnv({ ...VALID, WHATSAPP_PHONE: phone })).toThrow(EnvError);
    },
  );

  it('en produccion se niega a arrancar con el telefono de ejemplo (R1/Q1)', () => {
    expect(() =>
      parseEnv({
        ...VALID,
        NODE_ENV: 'production',
        WHATSAPP_PHONE: PLACEHOLDER_WHATSAPP_PHONE,
      }),
    ).toThrow('WHATSAPP_PHONE sigue siendo el número de ejemplo; configúralo antes de desplegar');
  });

  it('en produccion arranca con un telefono real', () => {
    const env = parseEnv({ ...VALID, NODE_ENV: 'production', WHATSAPP_PHONE: '573012223344' });
    expect(env.isProduction).toBe(true);
    expect(env.WHATSAPP_PHONE).toBe('573012223344');
  });

  it('en desarrollo el telefono de ejemplo es aceptable', () => {
    expect(parseEnv(VALID).WHATSAPP_PHONE).toBe(PLACEHOLDER_WHATSAPP_PHONE);
  });

  it('en tests exige DATABASE_URL_TEST y la usa como conexion efectiva', () => {
    expect(() => parseEnv({ ...VALID, NODE_ENV: 'test' })).toThrow(/DATABASE_URL_TEST/);

    const env = parseEnv({
      ...VALID,
      NODE_ENV: 'test',
      DATABASE_URL_TEST: 'postgres://ritualee:secreta@localhost:5432/ritualee_test',
    });
    expect(env.databaseUrl).toContain('ritualee_test');
  });

  it('acepta varios origenes de CORS separados por comas', () => {
    const env = parseEnv({
      ...VALID,
      CORS_ORIGIN: 'http://localhost:5173, http://127.0.0.1:5173',
    });
    expect(env.corsOrigins).toEqual(['http://localhost:5173', 'http://127.0.0.1:5173']);
  });
});
