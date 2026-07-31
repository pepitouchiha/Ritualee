import type { Db } from '../../db/pool.js';

export type AdminUserRow = {
  id: string;
  email: string;
  password_hash: string;
  display_name: string;
  is_active: boolean;
};

const COLUMNS = 'id, email, password_hash, display_name, is_active';

export async function findAdminByEmail(db: Db, email: string): Promise<AdminUserRow | null> {
  const result = await db.query<AdminUserRow>(
    `SELECT ${COLUMNS} FROM admin_users WHERE lower(email) = lower($1)`,
    [email],
  );
  return result.rows[0] ?? null;
}

export async function findActiveAdminById(db: Db, id: string): Promise<AdminUserRow | null> {
  const result = await db.query<AdminUserRow>(
    `SELECT ${COLUMNS} FROM admin_users WHERE id = $1 AND is_active`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function touchLastLogin(db: Db, id: string): Promise<void> {
  await db.query('UPDATE admin_users SET last_login_at = now() WHERE id = $1', [id]);
}
