/** Mismo patron que el CHECK de la base de datos. */
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Marcas diacriticas combinantes (bloque Unicode U+0300..U+036F). */
const COMBINING_MARKS = /[̀-ͯ]/g;

/**
 * `slugify('Bata Satín Aurora')` -> `'bata-satin-aurora'`.
 * Quita tildes (NFD + strip de diacriticos), pasa a minusculas y une con guiones.
 */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isValidSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}
