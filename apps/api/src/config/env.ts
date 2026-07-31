import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';
import { z } from 'zod';

/** Raiz del paquete `apps/api` (funciona igual desde `src/` y desde `dist/`). */
export const API_ROOT = fileURLToPath(new URL('../..', import.meta.url));
/** Raiz del monorepo, donde vive el unico `.env`. */
export const REPO_ROOT = path.resolve(API_ROOT, '..', '..');

const ROOT_ENV_FILE = path.join(REPO_ROOT, '.env');
if (existsSync(ROOT_ENV_FILE)) {
  // `override: false` -> lo que ya este en el entorno real manda sobre el archivo.
  dotenv.config({ path: ROOT_ENV_FILE, override: false });
}

/** Numero de ejemplo del plan (Q1/R1): prohibido en produccion. */
export const PLACEHOLDER_WHATSAPP_PHONE = '573001234567';

const booleanish = z
  .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
  .transform((value) => value === true || value === 'true' || value === '1');

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  DATABASE_URL: z
    .string({ required_error: 'DATABASE_URL es obligatoria' })
    .min(1, 'DATABASE_URL no puede estar vacia'),
  DATABASE_URL_TEST: z.string().min(1).optional(),

  JWT_SECRET: z
    .string({ required_error: 'JWT_SECRET es obligatoria' })
    .min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
  COOKIE_SECURE: booleanish.default(false),

  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  PUBLIC_BASE_URL: z
    .string()
    .url('PUBLIC_BASE_URL debe ser una URL absoluta')
    .default('http://localhost:3000'),

  UPLOAD_DIR: z.string().min(1).default('./uploads'),
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(64).default(8),

  STORE_NAME: z.string().min(1).default('Ritualeé'),
  WHATSAPP_PHONE: z
    .string({ required_error: 'WHATSAPP_PHONE es obligatoria' })
    .regex(
      /^[1-9]\d{7,14}$/,
      'WHATSAPP_PHONE debe ser solo digitos, con indicativo de pais y sin + ni espacios',
    ),

  // Solo las usa el seed; la API arranca sin ellas.
  ADMIN_EMAIL: z.string().email('ADMIN_EMAIL debe ser un email valido').optional(),
  ADMIN_PASSWORD: z.string().min(8, 'ADMIN_PASSWORD debe tener al menos 8 caracteres').optional(),
});

type RawEnv = z.infer<typeof EnvSchema>;

export interface AppEnv extends RawEnv {
  /** Conexion efectiva segun el entorno (en tests, `DATABASE_URL_TEST`). */
  databaseUrl: string;
  /** `UPLOAD_DIR` resuelto a ruta absoluta. */
  uploadDir: string;
  /** Origenes permitidos por CORS (`CORS_ORIGIN` admite lista separada por comas). */
  corsOrigins: string[];
  isProduction: boolean;
  isTest: boolean;
}

/** Error de configuracion: mensaje legible, sin stack ruidoso. */
export class EnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvError';
  }
}

/**
 * Valida el entorno y devuelve la configuracion ya normalizada.
 * Es una funcion pura sobre `source` para poder testearla (BE-3).
 */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const result = EnvSchema.safeParse(source);

  if (!result.success) {
    const lines = result.error.issues.map((issue) => {
      const name = issue.path.join('.') || '(raiz)';
      return `  - ${name}: ${issue.message}`;
    });
    throw new EnvError(
      `Configuracion invalida. Revisa tu archivo .env (parte de .env.example):\n${lines.join('\n')}`,
    );
  }

  const parsed = result.data;
  const isProduction = parsed.NODE_ENV === 'production';
  const isTest = parsed.NODE_ENV === 'test';

  // R1 / Q1: no se despliega con el numero de ejemplo.
  if (isProduction && parsed.WHATSAPP_PHONE === PLACEHOLDER_WHATSAPP_PHONE) {
    throw new EnvError(
      'WHATSAPP_PHONE sigue siendo el número de ejemplo; configúralo antes de desplegar',
    );
  }

  if (isTest && !parsed.DATABASE_URL_TEST) {
    throw new EnvError(
      'Configuracion invalida. Con NODE_ENV=test hace falta DATABASE_URL_TEST para no tocar la base de datos de desarrollo.',
    );
  }

  const databaseUrl = isTest
    ? (parsed.DATABASE_URL_TEST ?? parsed.DATABASE_URL)
    : parsed.DATABASE_URL;

  return Object.freeze({
    ...parsed,
    databaseUrl,
    uploadDir: path.resolve(API_ROOT, parsed.UPLOAD_DIR),
    corsOrigins: parsed.CORS_ORIGIN.split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0),
    isProduction,
    isTest,
  });
}

export const env: AppEnv = parseEnv();
