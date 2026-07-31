import { AppError } from './errors.js';

/** Forma minima de un error de `pg` (no importamos la clase para poder testear). */
export interface PgErrorLike {
  code?: string;
  constraint?: string;
  detail?: string;
  message?: string;
  table?: string;
}

export function isPgError(value: unknown): value is PgErrorLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    typeof (value as { code?: unknown }).code === 'string'
  );
}

const UNIQUE_MESSAGES: Array<{ match: RegExp; message: string }> = [
  {
    match: /product_variants_product_id_size_id_color_id_key/,
    message: 'Ya existe una variante con esa talla y color',
  },
  { match: /_slug_key$/, message: 'Ya existe un registro con ese slug' },
  { match: /_code_key$/, message: 'Ya existe una talla con ese codigo' },
  { match: /_sku_key$/, message: 'Ya existe una variante con ese SKU' },
  { match: /admin_users_email/, message: 'Ya existe un usuario con ese email' },
  { match: /product_images_storage_key_key/, message: 'Ya existe una imagen con esa ruta' },
];

const FOREIGN_KEY_RULES: Array<{ match: RegExp; build: () => AppError }> = [
  {
    match: /^products_category_id_fkey$/,
    build: () =>
      new AppError(
        'CATEGORY_NOT_EMPTY',
        409,
        'Esta categoria tiene productos asociados. Muevelos o eliminalos primero.',
      ),
  },
  {
    match: /^product_variants_size_id_fkey$/,
    build: () => new AppError('CONFLICT', 409, 'Hay productos usando esta talla'),
  },
  {
    match: /^product_variants_color_id_fkey$/,
    build: () => new AppError('CONFLICT', 409, 'Hay productos usando este color'),
  },
];

/**
 * Traduce un error de PostgreSQL al envelope de la API.
 * Unico mapa de la aplicacion (BE-6). Devuelve `null` si no hay traduccion:
 * en ese caso el error handler responde 500 generico.
 */
export function translatePgError(error: PgErrorLike): AppError | null {
  const constraint = error.constraint ?? '';
  const message = error.message ?? '';

  switch (error.code) {
    case '23505': {
      const known = UNIQUE_MESSAGES.find((rule) => rule.match.test(constraint));
      return new AppError('CONFLICT', 409, known?.message ?? 'El registro ya existe');
    }

    case '23503': {
      const known = FOREIGN_KEY_RULES.find((rule) => rule.match.test(constraint));
      if (known) return known.build();
      return new AppError('NOT_FOUND', 404, 'El recurso relacionado no existe');
    }

    case '23514': {
      // `assert_variant_size_group()` levanta 23514 sin constraint asociada (D9).
      if (/grupo de la categoria/i.test(message)) {
        return new AppError(
          'INCOMPATIBLE_SIZE_GROUP',
          409,
          'La talla no aplica al tipo de tallaje de la categoria',
        );
      }
      return new AppError('VALIDATION_ERROR', 400, 'Los datos enviados no son validos');
    }

    case '22P02': // invalid text representation (uuid mal formado, por ejemplo)
    case '22001': // string demasiado largo para el tipo
      return new AppError('VALIDATION_ERROR', 400, 'Los datos enviados no son validos');

    default:
      return null;
  }
}
