import type { AdminUserDto } from '@ritualee/shared';
import bcrypt from 'bcryptjs';

import type { Db } from '../../db/pool.js';
import { BCRYPT_COST } from '../../db/seed.js';
import { unauthorized } from '../../lib/errors.js';
import type { AdminUserRow } from './auth.repository.js';
import { findActiveAdminById, findAdminByEmail, touchLastLogin } from './auth.repository.js';
import { signAdminToken } from './auth.tokens.js';

/** Mismo mensaje para credenciales malas y usuario inexistente (BE-10). */
const INVALID_CREDENTIALS = 'Credenciales inválidas';

let dummyHash: string | null = null;

/**
 * Hash de descarte para comparar siempre, incluso si el usuario no existe:
 * asi el tiempo de respuesta no revela si un email esta registrado.
 */
function getDummyHash(): string {
  dummyHash ??= bcrypt.hashSync('contrasena-que-no-existe', BCRYPT_COST);
  return dummyHash;
}

export function toAdminUserDto(row: AdminUserRow): AdminUserDto {
  return { id: row.id, email: row.email, displayName: row.display_name };
}

export interface LoginResult {
  user: AdminUserDto;
  token: string;
}

export async function login(db: Db, email: string, password: string): Promise<LoginResult> {
  const row = await findAdminByEmail(db, email);
  const hash = row?.password_hash ?? getDummyHash();
  const passwordMatches = await bcrypt.compare(password, hash);

  if (!row || !row.is_active || !passwordMatches) {
    throw unauthorized(INVALID_CREDENTIALS);
  }

  await touchLastLogin(db, row.id);
  const token = await signAdminToken({ sub: row.id, email: row.email });

  return { user: toAdminUserDto(row), token };
}

export async function getAdminById(db: Db, id: string): Promise<AdminUserDto | null> {
  const row = await findActiveAdminById(db, id);
  return row ? toAdminUserDto(row) : null;
}
