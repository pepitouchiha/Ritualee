import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';

import type { CategorySizeGroup, SizeGroup } from '@ritualee/shared';

import { env } from '../config/env.js';
import type { Db } from './pool.js';
import { closePool, pool } from './pool.js';

export const BCRYPT_COST = 12;

// ---------------------------------------------------------------------------
// Datos base (editables despues desde el panel)
// ---------------------------------------------------------------------------

export interface SeedSize {
  code: string;
  label: string;
  sizeGroup: SizeGroup;
  position: number;
}

/** 11 tallas. Los huecos en `position` permiten insertar nuevas sin reordenar. */
export const SEED_SIZES: readonly SeedSize[] = [
  { code: 'S', label: 'Talla S', sizeGroup: 'ropa', position: 0 },
  { code: 'M', label: 'Talla M', sizeGroup: 'ropa', position: 1 },
  { code: 'L', label: 'Talla L', sizeGroup: 'ropa', position: 2 },
  { code: 'XL', label: 'Talla XL', sizeGroup: 'ropa', position: 3 },
  { code: '35', label: 'Talla 35', sizeGroup: 'calzado', position: 20 },
  { code: '36', label: 'Talla 36', sizeGroup: 'calzado', position: 21 },
  { code: '37', label: 'Talla 37', sizeGroup: 'calzado', position: 22 },
  { code: '38', label: 'Talla 38', sizeGroup: 'calzado', position: 23 },
  { code: '39', label: 'Talla 39', sizeGroup: 'calzado', position: 24 },
  { code: '40', label: 'Talla 40', sizeGroup: 'calzado', position: 25 },
  { code: 'U', label: 'Única', sizeGroup: 'unica', position: 90 },
];

export interface SeedColor {
  slug: string;
  name: string;
  hex: string;
  position: number;
}

export const SEED_COLORS: readonly SeedColor[] = [
  { slug: 'marfil', name: 'Marfil', hex: '#f4efe9', position: 0 },
  { slug: 'rosa-palo', name: 'Rosa palo', hex: '#dfb1be', position: 1 },
  { slug: 'vino', name: 'Vino', hex: '#a25066', position: 2 },
  { slug: 'negro', name: 'Negro', hex: '#101010', position: 3 },
  { slug: 'champagne', name: 'Champagne', hex: '#e8d9c3', position: 4 },
];

export interface SeedCategory {
  slug: string;
  name: string;
  sizeGroup: CategorySizeGroup;
  position: number;
}

/** Q2 (revision 2): 4 categorias. «Accesorios» NO se siembra. */
export const SEED_CATEGORIES: readonly SeedCategory[] = [
  { slug: 'pijamas', name: 'Pijamas', sizeGroup: 'ropa', position: 0 },
  { slug: 'batas', name: 'Batas/Robes', sizeGroup: 'ropa', position: 1 },
  { slug: 'pantuflas', name: 'Pantuflas', sizeGroup: 'calzado', position: 2 },
  { slug: 'sets-de-descanso', name: 'Sets de descanso', sizeGroup: 'ropa', position: 3 },
];

// ---------------------------------------------------------------------------
// Seed base
// ---------------------------------------------------------------------------

const hashCache = new Map<string, string>();

/** bcrypt cost 12 es caro a proposito; en tests se reutiliza el hash. */
async function hashPassword(password: string): Promise<string> {
  const cached = hashCache.get(password);
  if (cached) return cached;
  const hash = await bcrypt.hash(password, BCRYPT_COST);
  hashCache.set(password, hash);
  return hash;
}

export async function seedSizes(db: Db): Promise<void> {
  for (const size of SEED_SIZES) {
    await db.query(
      `INSERT INTO sizes (code, label, size_group, position)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (code) DO NOTHING`,
      [size.code, size.label, size.sizeGroup, size.position],
    );
  }
}

export async function seedColors(db: Db): Promise<void> {
  for (const color of SEED_COLORS) {
    await db.query(
      `INSERT INTO colors (slug, name, hex, position)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO NOTHING`,
      [color.slug, color.name, color.hex, color.position],
    );
  }
}

export async function seedCategories(db: Db): Promise<void> {
  for (const category of SEED_CATEGORIES) {
    await db.query(
      `INSERT INTO categories (slug, name, size_group, position)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO NOTHING`,
      [category.slug, category.name, category.sizeGroup, category.position],
    );
  }
}

export interface AdminSeedInput {
  email: string;
  password: string;
  displayName?: string;
}

/** Crea la cuenta de administracion si no existe. Nunca imprime la contrasena. */
export async function seedAdminUser(db: Db, input: AdminSeedInput): Promise<'created' | 'skipped'> {
  const existing = await db.query<{ id: string }>(
    'SELECT id FROM admin_users WHERE lower(email) = lower($1)',
    [input.email],
  );
  if (existing.rows.length > 0) return 'skipped';

  const passwordHash = await hashPassword(input.password);
  await db.query(
    `INSERT INTO admin_users (email, password_hash, display_name)
     VALUES ($1, $2, $3)`,
    [input.email, passwordHash, input.displayName ?? 'Administradora'],
  );
  return 'created';
}

export interface SeedBaseOptions {
  admin?: AdminSeedInput | undefined;
}

/** Tallas + colores + categorias (+ admin si se pasa). Idempotente. */
export async function seedBase(db: Db, options: SeedBaseOptions = {}): Promise<void> {
  await seedSizes(db);
  await seedColors(db);
  await seedCategories(db);
  if (options.admin) await seedAdminUser(db, options.admin);
}

// ---------------------------------------------------------------------------
// Seed de demostracion (--demo)
// ---------------------------------------------------------------------------

interface DemoVariant {
  sizeCode: string;
  colorSlug: string;
  isSoldOut?: boolean;
}

interface DemoProduct {
  slug: string;
  name: string;
  categorySlug: string;
  priceCop: number;
  shortDescription: string;
  description: string;
  composition: string;
  careInstructions: string;
  position: number;
  isSoldOut?: boolean;
  variants: DemoVariant[];
}

/** Cubre los tres grupos de talla: ropa (S/M/L), calzado (37/38/39) y unica (U). */
export const DEMO_PRODUCTS: readonly DemoProduct[] = [
  {
    slug: 'pijama-satin-aurora',
    name: 'Pijama Satín Aurora',
    categorySlug: 'pijamas',
    priceCop: 189000,
    shortDescription: 'Conjunto de satín con ribete contrastado.',
    description:
      'Camisa de manga corta y pantalón largo en satín de caída fluida. Un ritual de descanso que se siente como un abrazo.',
    composition: '100% satín de poliéster',
    careInstructions:
      'Lavar a mano en agua fría. No usar blanqueador. Planchar a baja temperatura.',
    position: 0,
    variants: [
      { sizeCode: 'S', colorSlug: 'rosa-palo' },
      { sizeCode: 'M', colorSlug: 'rosa-palo' },
      { sizeCode: 'L', colorSlug: 'rosa-palo' },
      { sizeCode: 'M', colorSlug: 'marfil' },
    ],
  },
  {
    slug: 'pijama-algodon-sereno',
    name: 'Pijama Algodón Sereno',
    categorySlug: 'pijamas',
    priceCop: 149000,
    shortDescription: 'Algodón peinado, corte holgado.',
    description: 'Pijama de algodón peinado con puños suaves, pensada para las noches cálidas.',
    composition: '100% algodón peinado',
    careInstructions: 'Lavar a máquina en ciclo suave. Secar a la sombra.',
    position: 1,
    variants: [
      { sizeCode: 'S', colorSlug: 'marfil' },
      { sizeCode: 'M', colorSlug: 'marfil' },
      { sizeCode: 'M', colorSlug: 'negro', isSoldOut: true },
    ],
  },
  {
    slug: 'bata-satin-lumiere',
    name: 'Bata Satín Lumière',
    categorySlug: 'batas',
    priceCop: 219000,
    shortDescription: 'Bata larga con cinturón del mismo tejido.',
    description:
      'Bata de satín con caída larga, mangas amplias y cinturón para ajustar a la cintura.',
    composition: '95% poliéster, 5% elastano',
    careInstructions: 'Lavar a mano. No retorcer. Colgar para secar.',
    position: 2,
    variants: [
      { sizeCode: 'M', colorSlug: 'vino' },
      { sizeCode: 'L', colorSlug: 'vino' },
      { sizeCode: 'U', colorSlug: 'champagne' },
    ],
  },
  {
    slug: 'pantuflas-nube',
    name: 'Pantuflas Nube',
    categorySlug: 'pantuflas',
    priceCop: 89000,
    shortDescription: 'Suela antideslizante y forro de peluche.',
    description: 'Pantuflas de interior con plantilla acolchada y suela antideslizante.',
    composition: 'Exterior 100% poliéster, suela de caucho',
    careInstructions: 'Limpiar con paño húmedo. No lavar a máquina.',
    position: 3,
    variants: [
      { sizeCode: '37', colorSlug: 'marfil' },
      { sizeCode: '38', colorSlug: 'marfil' },
      { sizeCode: '39', colorSlug: 'marfil' },
    ],
  },
  {
    slug: 'pantuflas-terciopelo-rosa',
    name: 'Pantuflas Terciopelo Rosa',
    categorySlug: 'pantuflas',
    priceCop: 99000,
    shortDescription: 'Terciopelo con moño frontal.',
    description: 'Pantuflas de terciopelo con detalle de moño y plantilla de espuma con memoria.',
    composition: 'Exterior 100% terciopelo de poliéster',
    careInstructions: 'Limpiar con paño húmedo.',
    position: 4,
    variants: [
      { sizeCode: '37', colorSlug: 'rosa-palo' },
      { sizeCode: '38', colorSlug: 'rosa-palo', isSoldOut: true },
    ],
  },
  {
    slug: 'set-de-descanso-ritual-nocturno',
    name: 'Set de Descanso Ritual Nocturno',
    categorySlug: 'sets-de-descanso',
    priceCop: 259000,
    shortDescription: 'Antifaz, scrunchie y bolsa de tela.',
    description:
      'El set completo para cerrar el día: antifaz de satín, scrunchie a juego y bolsa de tela para guardarlo todo.',
    composition: 'Satín de poliéster y algodón',
    careInstructions: 'Lavar a mano en agua fría.',
    position: 5,
    variants: [
      { sizeCode: 'U', colorSlug: 'champagne' },
      { sizeCode: 'U', colorSlug: 'marfil' },
    ],
  },
];

async function loadLookup(db: Db, table: 'sizes' | 'colors' | 'categories', keyColumn: string) {
  const result = await db.query<{ key: string; id: string }>(
    `SELECT ${keyColumn} AS key, id FROM ${table}`,
  );
  return new Map(result.rows.map((row) => [row.key, row.id]));
}

/** 6 productos de ejemplo con variantes, sin imagenes. Idempotente. */
export async function seedDemo(db: Db): Promise<void> {
  const [sizes, colors, categories] = await Promise.all([
    loadLookup(db, 'sizes', 'code'),
    loadLookup(db, 'colors', 'slug'),
    loadLookup(db, 'categories', 'slug'),
  ]);

  for (const product of DEMO_PRODUCTS) {
    const categoryId = categories.get(product.categorySlug);
    if (!categoryId) {
      throw new Error(`El seed de demo necesita la categoria "${product.categorySlug}"`);
    }

    await db.query(
      `INSERT INTO products (
         category_id, slug, name, short_description, description, composition,
         care_instructions, price_cop, is_published, is_sold_out, position
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9, $10)
       ON CONFLICT (slug) DO NOTHING`,
      [
        categoryId,
        product.slug,
        product.name,
        product.shortDescription,
        product.description,
        product.composition,
        product.careInstructions,
        product.priceCop,
        product.isSoldOut ?? false,
        product.position,
      ],
    );

    const found = await db.query<{ id: string }>('SELECT id FROM products WHERE slug = $1', [
      product.slug,
    ]);
    const productId = found.rows[0]?.id;
    if (!productId) throw new Error(`No se pudo crear el producto de demo "${product.slug}"`);

    let position = 0;
    for (const variant of product.variants) {
      const sizeId = sizes.get(variant.sizeCode);
      const colorId = colors.get(variant.colorSlug);
      if (!sizeId) throw new Error(`El seed de demo necesita la talla "${variant.sizeCode}"`);
      if (!colorId) throw new Error(`El seed de demo necesita el color "${variant.colorSlug}"`);

      await db.query(
        `INSERT INTO product_variants (product_id, size_id, color_id, is_sold_out, position)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (product_id, size_id, color_id) DO NOTHING`,
        [productId, sizeId, colorId, variant.isSoldOut ?? false, position],
      );
      position += 1;
    }
  }
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const isDirectRun =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const withDemo = process.argv.includes('--demo');
  try {
    if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
      throw new Error(
        'Faltan ADMIN_EMAIL y/o ADMIN_PASSWORD en .env: son necesarias para crear la cuenta del panel.',
      );
    }

    await seedBase(pool, {
      admin: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD },
    });
    console.log(`Tallas, colores y categorias listos. Admin: ${env.ADMIN_EMAIL}`);

    if (withDemo) {
      await seedDemo(pool);
      console.log(`Seed de demo aplicado (${DEMO_PRODUCTS.length} productos).`);
    }
    console.log('Seed completado.');
  } catch (error) {
    console.error(`Fallo el seed: ${(error as Error).message}`);
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}
