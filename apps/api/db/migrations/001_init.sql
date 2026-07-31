-- 001_init.sql — esquema inicial de Ritualee.
-- Modelo de datos de docs/plan/01-catalogo-y-pedido-whatsapp.md (revision 2).
-- El runner aplica cada archivo dentro de su propia transaccion.

CREATE EXTENSION IF NOT EXISTS pg_trgm;   -- busqueda por nombre con ILIKE

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------

CREATE TABLE categories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  description text,
  -- 'unica' NO es asignable a una categoria: es un grupo transversal (D9).
  size_group  text NOT NULL DEFAULT 'ropa' CHECK (size_group IN ('ropa', 'calzado')),
  position    integer NOT NULL DEFAULT 0,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_categories_position ON categories (position, name);

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- sizes
-- ---------------------------------------------------------------------------

CREATE TABLE sizes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code       text NOT NULL UNIQUE CHECK (char_length(code) BETWEEN 1 AND 10),
  label      text NOT NULL,
  size_group text NOT NULL CHECK (size_group IN ('ropa', 'calzado', 'unica')),
  position   integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_sizes_group ON sizes (size_group, position, code);

CREATE TRIGGER trg_sizes_updated_at
  BEFORE UPDATE ON sizes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- colors
-- ---------------------------------------------------------------------------

CREATE TABLE colors (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text NOT NULL,
  hex           text NOT NULL CHECK (hex ~* '^#[0-9a-f]{6}$'),
  hex_secondary text CHECK (hex_secondary ~* '^#[0-9a-f]{6}$'),
  position      integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_colors_position ON colors (position, name);

CREATE TRIGGER trg_colors_updated_at
  BEFORE UPDATE ON colors
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------

CREATE TABLE products (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id       uuid NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  slug              text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name              text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  short_description text CHECK (char_length(short_description) <= 200),
  description       text,
  composition       text,
  care_instructions text,
  -- D4: pesos colombianos como entero, sin decimales.
  price_cop         integer NOT NULL CHECK (price_cop >= 0),
  is_published      boolean NOT NULL DEFAULT false,
  is_sold_out       boolean NOT NULL DEFAULT false,
  position          integer NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_category  ON products (category_id);
CREATE INDEX idx_products_published ON products (is_published, position, created_at DESC);
CREATE INDEX idx_products_name_trgm ON products USING gin (name gin_trgm_ops);

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- product_variants
-- ---------------------------------------------------------------------------

CREATE TABLE product_variants (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  size_id     uuid NOT NULL REFERENCES sizes (id) ON DELETE RESTRICT,
  color_id    uuid NOT NULL REFERENCES colors (id) ON DELETE RESTRICT,
  sku         text,
  is_sold_out boolean NOT NULL DEFAULT false,
  position    integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_variants_product_id_size_id_color_id_key
    UNIQUE (product_id, size_id, color_id)
);

CREATE UNIQUE INDEX product_variants_sku_key ON product_variants (sku) WHERE sku IS NOT NULL;
CREATE INDEX idx_variants_product ON product_variants (product_id, position);
CREATE INDEX idx_variants_size    ON product_variants (size_id);
CREATE INDEX idx_variants_color   ON product_variants (color_id);

CREATE TRIGGER trg_product_variants_updated_at
  BEFORE UPDATE ON product_variants
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- Invariante de grupo de talla (D9) — red de seguridad en la base de datos.
-- El mensaje util para la administradora lo produce la validacion del servicio.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION assert_variant_size_group() RETURNS trigger AS $$
DECLARE bad_count integer;
BEGIN
  SELECT count(*) INTO bad_count
  FROM product_variants v
  JOIN products  p ON p.id = v.product_id
  JOIN categories c ON c.id = p.category_id
  JOIN sizes     s ON s.id = v.size_id
  WHERE s.size_group <> 'unica'
    AND s.size_group <> c.size_group
    AND (
      (TG_TABLE_NAME = 'product_variants' AND v.id = NEW.id) OR
      (TG_TABLE_NAME = 'products'         AND p.id = NEW.id) OR
      (TG_TABLE_NAME = 'categories'       AND c.id = NEW.id)
    );

  IF bad_count > 0 THEN
    RAISE EXCEPTION 'Talla incompatible con el grupo de la categoria (% variantes)', bad_count
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_variant_size_group
  AFTER INSERT OR UPDATE OF product_id, size_id ON product_variants
  DEFERRABLE INITIALLY IMMEDIATE
  FOR EACH ROW EXECUTE FUNCTION assert_variant_size_group();

CREATE CONSTRAINT TRIGGER trg_product_category_size_group
  AFTER UPDATE OF category_id ON products
  DEFERRABLE INITIALLY IMMEDIATE
  FOR EACH ROW EXECUTE FUNCTION assert_variant_size_group();

CREATE CONSTRAINT TRIGGER trg_category_size_group
  AFTER UPDATE OF size_group ON categories
  DEFERRABLE INITIALLY IMMEDIATE
  FOR EACH ROW EXECUTE FUNCTION assert_variant_size_group();

-- ---------------------------------------------------------------------------
-- product_images
-- ---------------------------------------------------------------------------

CREATE TABLE product_images (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  color_id    uuid REFERENCES colors (id) ON DELETE SET NULL,
  storage_key text NOT NULL UNIQUE,
  thumb_key   text NOT NULL,
  alt_text    text NOT NULL DEFAULT '',
  width       integer NOT NULL CHECK (width > 0),
  height      integer NOT NULL CHECK (height > 0),
  position    integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_images_product ON product_images (product_id, position);
CREATE INDEX idx_images_color   ON product_images (color_id);

CREATE TRIGGER trg_product_images_updated_at
  BEFORE UPDATE ON product_images
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- admin_users
-- ---------------------------------------------------------------------------

CREATE TABLE admin_users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL,
  password_hash text NOT NULL,
  display_name  text NOT NULL,
  is_active     boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX admin_users_email_lower_key ON admin_users (lower(email));

CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON admin_users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
