import { expect, it } from 'vitest';

import { pool } from '../../src/db/pool.js';
import { runMigrations } from '../../src/db/migrate.js';
import { seedBase, seedDemo, SEED_CATEGORIES, SEED_SIZES } from '../../src/db/seed.js';
import { describeIfDb } from '../helpers/db.js';

const describeDb = await describeIfDb();

describeDb('migraciones y seed', () => {
  it('runMigrations es idempotente: la segunda vez no aplica nada', async () => {
    const executed = await runMigrations(pool);
    expect(executed).toEqual([]);

    const applied = await pool.query<{ version: string }>(
      'SELECT version FROM schema_migrations ORDER BY version',
    );
    expect(applied.rows.map((row) => row.version)).toContain('001_init.sql');
  });

  it('crea los indices declarados en el plan', async () => {
    const result = await pool.query<{ indexname: string }>(
      "SELECT indexname FROM pg_indexes WHERE tablename IN ('products', 'sizes', 'product_variants')",
    );
    const names = result.rows.map((row) => row.indexname);

    expect(names).toEqual(
      expect.arrayContaining([
        'idx_products_published',
        'idx_products_name_trgm',
        'idx_products_category',
        'idx_sizes_group',
        'idx_variants_product',
        'idx_variants_size',
        'idx_variants_color',
      ]),
    );
  });

  it('instala los cuatro constraint triggers de D9', async () => {
    const result = await pool.query<{ tgname: string }>(
      `SELECT tgname FROM pg_trigger WHERE NOT tgisinternal AND tgname LIKE '%size_group%'`,
    );
    expect(result.rows.map((row) => row.tgname).sort()).toEqual([
      'trg_category_size_group',
      'trg_product_category_size_group',
      'trg_size_group_change',
      'trg_variant_size_group',
    ]);
  });

  it('updated_at se actualiza solo', async () => {
    const inserted = await pool.query<{ id: string; updated_at: Date }>(
      `INSERT INTO colors (slug, name, hex) VALUES ('probeta', 'Probeta', '#123456')
       RETURNING id, updated_at`,
    );
    const before = inserted.rows[0];
    expect(before).toBeDefined();

    const updated = await pool.query<{ updated_at: Date }>(
      `UPDATE colors SET name = 'Probeta 2' WHERE id = $1 RETURNING updated_at`,
      [before!.id],
    );

    expect(updated.rows[0]!.updated_at.getTime()).toBeGreaterThanOrEqual(
      before!.updated_at.getTime(),
    );
  });

  it('el seed base es idempotente y siembra 11 tallas, 5 colores y 4 categorias', async () => {
    await seedBase(pool);
    await seedBase(pool);

    const sizes = await pool.query<{ total: string }>('SELECT count(*) AS total FROM sizes');
    const colors = await pool.query<{ total: string }>('SELECT count(*) AS total FROM colors');
    const categories = await pool.query<{ total: string }>(
      'SELECT count(*) AS total FROM categories',
    );
    const accesorios = await pool.query<{ total: string }>(
      "SELECT count(*) AS total FROM categories WHERE slug = 'accesorios'",
    );

    expect(Number(sizes.rows[0]!.total)).toBe(SEED_SIZES.length);
    expect(Number(sizes.rows[0]!.total)).toBe(11);
    expect(Number(colors.rows[0]!.total)).toBe(5);
    expect(Number(categories.rows[0]!.total)).toBe(SEED_CATEGORIES.length);
    expect(Number(categories.rows[0]!.total)).toBe(4);
    expect(Number(accesorios.rows[0]!.total)).toBe(0);
  });

  it('el seed de demo entra sin disparar el trigger de grupo de talla', async () => {
    await seedDemo(pool);
    await seedDemo(pool);

    const products = await pool.query<{ total: string }>('SELECT count(*) AS total FROM products');
    expect(Number(products.rows[0]!.total)).toBe(6);

    const variants = await pool.query<{ total: string }>(
      'SELECT count(*) AS total FROM product_variants',
    );
    expect(Number(variants.rows[0]!.total)).toBeGreaterThan(0);

    // Ninguna variante viola la invariante D9.
    const inconsistentes = await pool.query<{ total: string }>(
      `SELECT count(*) AS total
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       JOIN categories c ON c.id = p.category_id
       JOIN sizes s ON s.id = v.size_id
       WHERE s.size_group <> 'unica' AND s.size_group <> c.size_group`,
    );
    expect(Number(inconsistentes.rows[0]!.total)).toBe(0);
  });
});
