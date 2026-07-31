-- 002_size_group_sizes_trigger.sql
-- Cuarto constraint trigger de D9: protege contra UPDATE sizes SET size_group = ...
-- Los tres triggers existentes cubren: variante, categoría del producto, grupo de la categoría.
-- Este cubre: grupo de la talla (tabla sizes).

-- Ampliar la función existente con una rama adicional para TG_TABLE_NAME = 'sizes'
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
      (TG_TABLE_NAME = 'categories'       AND c.id = NEW.id) OR
      (TG_TABLE_NAME = 'sizes'            AND s.id = NEW.id)
    );

  IF bad_count > 0 THEN
    RAISE EXCEPTION 'Talla incompatible con el grupo de la categoria (% variantes)', bad_count
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Cuarto constraint trigger: protege cambios de size_group en la tabla sizes
CREATE CONSTRAINT TRIGGER trg_size_group_change
  AFTER UPDATE OF size_group ON sizes
  DEFERRABLE INITIALLY IMMEDIATE
  FOR EACH ROW EXECUTE FUNCTION assert_variant_size_group();
