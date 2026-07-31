/**
 * Utilidades para construir SQL parametrizado.
 * Los nombres de columna SIEMPRE vienen de literales del repositorio,
 * nunca del input del usuario. Los valores siempre viajan como parametros.
 */

export interface SetClause {
  /** Fragmento `col1 = $1, col2 = $2` (vacio si no hay campos que actualizar). */
  sql: string;
  values: unknown[];
  /** Siguiente indice de parametro libre. */
  nextIndex: number;
  isEmpty: boolean;
}

/**
 * Construye la clausula SET de un PATCH parcial.
 * Ignora las claves `undefined` (campo ausente) pero respeta `null` (borrado explicito).
 */
export function buildSetClause(patch: Record<string, unknown>, firstIndex = 1): SetClause {
  const entries = Object.entries(patch).filter(([, value]) => value !== undefined);
  const fragments = entries.map(([column], index) => `${column} = $${firstIndex + index}`);

  return {
    sql: fragments.join(', '),
    values: entries.map(([, value]) => value),
    nextIndex: firstIndex + entries.length,
    isEmpty: entries.length === 0,
  };
}

/** `count(*)` y `bigint` llegan como string desde `pg`. */
export function toCount(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

/** `timestamptz` llega como `Date`. La API lo serializa en ISO 8601 UTC. */
export function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}
