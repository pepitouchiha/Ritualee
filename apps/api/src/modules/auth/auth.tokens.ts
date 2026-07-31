import { SignJWT, jwtVerify } from 'jose';

import { env } from '../../config/env.js';

/** D7: JWT HS256 con expiracion de 8 horas. */
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

const ALGORITHM = 'HS256';
const secretKey = new TextEncoder().encode(env.JWT_SECRET);

export interface AdminTokenClaims {
  sub: string;
  email: string;
}

export async function signAdminToken(claims: AdminTokenClaims): Promise<string> {
  return new SignJWT({ email: claims.email })
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretKey);
}

/** Lanza si el token es invalido, esta expirado o le faltan claims. */
export async function verifyAdminToken(token: string): Promise<AdminTokenClaims> {
  const { payload } = await jwtVerify(token, secretKey, { algorithms: [ALGORITHM] });

  const sub = payload.sub;
  const email = payload['email'];
  if (typeof sub !== 'string' || typeof email !== 'string') {
    throw new Error('El token no contiene los claims esperados');
  }
  return { sub, email };
}
