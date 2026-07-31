import type {
  AdminProductDetailDto,
  AdminProductListItemDto,
  CategoryDto,
  ColorDto,
  ProductDetailDto,
  ProductImageDto,
  ProductListItemDto,
  ProductVariantDto,
  SizeDto,
} from '@ritualee/shared';

import { env } from '../../config/env.js';
import { toCount, toIso } from '../../lib/sql.js';
import type {
  CategoryRow,
  ColorRow,
  ImageRow,
  ProductRow,
  SizeRow,
  VariantRow,
} from './catalog.repository.js';

const PUBLIC_BASE = env.PUBLIC_BASE_URL.replace(/\/+$/, '');

/** `products/<id>/<uuid>.webp` -> `http://localhost:3000/uploads/products/...` */
export function toPublicUrl(storageKey: string): string {
  return `${PUBLIC_BASE}/uploads/${storageKey.replace(/^\/+/, '')}`;
}

// ---------------------------------------------------------------------------
// Regla de disponibilidad D1 — unica implementacion
// ---------------------------------------------------------------------------

export interface EffectiveSoldOutInput {
  /** Bandera cruda del producto. */
  isSoldOut: boolean;
  /** Variantes con `is_sold_out = false`. */
  availableVariantCount: number;
}

/**
 * `producto_agotado = producto.is_sold_out || no hay ninguna variante disponible`.
 * Un producto sin variantes esta agotado: no hay nada que se pueda pedir.
 */
export function computeEffectiveSoldOut(input: EffectiveSoldOutInput): boolean {
  return input.isSoldOut || input.availableVariantCount === 0;
}

/** `variante_disponible = is_published && !producto.is_sold_out && !variante.is_sold_out`. */
export function computeVariantAvailable(input: {
  isPublished: boolean;
  productSoldOut: boolean;
  variantSoldOut: boolean;
}): boolean {
  return input.isPublished && !input.productSoldOut && !input.variantSoldOut;
}

// ---------------------------------------------------------------------------
// Mapeadores simples
// ---------------------------------------------------------------------------

export function mapCategory(row: CategoryRow): CategoryDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    sizeGroup: row.size_group,
    position: row.position,
    isActive: row.is_active,
    productCount: toCount(row.product_count),
  };
}

export function mapColor(row: ColorRow): ColorDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    hex: row.hex,
    hexSecondary: row.hex_secondary,
    position: row.position,
  };
}

export function mapSize(row: SizeRow): SizeDto {
  return {
    id: row.id,
    code: row.code,
    label: row.label,
    sizeGroup: row.size_group,
    position: row.position,
  };
}

export function mapImage(row: ImageRow): ProductImageDto {
  return {
    id: row.id,
    url: toPublicUrl(row.storage_key),
    thumbUrl: toPublicUrl(row.thumb_key),
    alt: row.alt_text,
    width: row.width,
    height: row.height,
    position: row.position,
    colorId: row.color_id,
  };
}

export function mapVariant(row: VariantRow): ProductVariantDto {
  return {
    id: row.id,
    size: {
      id: row.size_id,
      code: row.size_code,
      label: row.size_label,
      sizeGroup: row.size_group,
      position: row.size_position,
    },
    color: {
      id: row.color_id,
      slug: row.color_slug,
      name: row.color_name,
      hex: row.color_hex,
      hexSecondary: row.color_hex_secondary,
      position: row.color_position,
    },
    sku: row.sku,
    isSoldOut: row.is_sold_out,
    position: row.position,
  };
}

// ---------------------------------------------------------------------------
// Productos
// ---------------------------------------------------------------------------

function mapCategoryRef(row: ProductRow): ProductListItemDto['category'] {
  return { id: row.category_id, slug: row.category_slug, name: row.category_name };
}

export function mapProductListItem(
  row: ProductRow,
  primaryImage: ImageRow | undefined,
  colors: ColorRow[],
): ProductListItemDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortDescription: row.short_description,
    priceCop: row.price_cop,
    isSoldOut: computeEffectiveSoldOut({
      isSoldOut: row.is_sold_out,
      availableVariantCount: toCount(row.available_variant_count),
    }),
    category: mapCategoryRef(row),
    primaryImage: primaryImage ? mapImage(primaryImage) : null,
    colors: colors.map(mapColor),
  };
}

/** Colores distintos presentes en las variantes, en orden de `position`. */
export function distinctColors(variants: VariantRow[]): ColorDto[] {
  const byId = new Map<string, ColorDto>();
  for (const variant of variants) {
    if (!byId.has(variant.color_id)) byId.set(variant.color_id, mapVariant(variant).color);
  }
  return [...byId.values()].sort(
    (a, b) => a.position - b.position || a.name.localeCompare(b.name, 'es'),
  );
}

/** Tallas distintas presentes en las variantes, en orden de `position`. */
export function distinctSizes(variants: VariantRow[]): SizeDto[] {
  const byId = new Map<string, SizeDto>();
  for (const variant of variants) {
    if (!byId.has(variant.size_id)) byId.set(variant.size_id, mapVariant(variant).size);
  }
  return [...byId.values()].sort(
    (a, b) => a.position - b.position || a.code.localeCompare(b.code, 'es'),
  );
}

export function mapProductDetail(
  row: ProductRow,
  images: ImageRow[],
  variants: VariantRow[],
): ProductDetailDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortDescription: row.short_description,
    priceCop: row.price_cop,
    isSoldOut: computeEffectiveSoldOut({
      isSoldOut: row.is_sold_out,
      availableVariantCount: toCount(row.available_variant_count),
    }),
    category: mapCategoryRef(row),
    colors: distinctColors(variants),
    description: row.description,
    composition: row.composition,
    careInstructions: row.care_instructions,
    images: images.map(mapImage),
    variants: variants.map(mapVariant),
    sizes: distinctSizes(variants),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export function mapAdminProductListItem(
  row: ProductRow,
  primaryImage: ImageRow | undefined,
  colors: ColorRow[],
): AdminProductListItemDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortDescription: row.short_description,
    priceCop: row.price_cop,
    category: mapCategoryRef(row),
    primaryImage: primaryImage ? mapImage(primaryImage) : null,
    colors: colors.map(mapColor),
    isPublished: row.is_published,
    isSoldOut: row.is_sold_out,
    effectiveSoldOut: computeEffectiveSoldOut({
      isSoldOut: row.is_sold_out,
      availableVariantCount: toCount(row.available_variant_count),
    }),
    variantCount: toCount(row.variant_count),
    imageCount: toCount(row.image_count),
    position: row.position,
    updatedAt: toIso(row.updated_at),
  };
}

export function mapAdminProductDetail(
  row: ProductRow,
  images: ImageRow[],
  variants: VariantRow[],
): AdminProductDetailDto {
  const primaryImage = images[0];
  return {
    ...mapAdminProductListItem(row, primaryImage, distinctColorRows(variants)),
    shortDescription: row.short_description,
    description: row.description,
    composition: row.composition,
    careInstructions: row.care_instructions,
    images: images.map(mapImage),
    variants: variants.map(mapVariant),
    categoryId: row.category_id,
    createdAt: toIso(row.created_at),
  };
}

/** Los colores del detalle salen de las variantes, no de una consulta aparte. */
function distinctColorRows(variants: VariantRow[]): ColorRow[] {
  const byId = new Map<string, ColorRow>();
  for (const variant of variants) {
    if (byId.has(variant.color_id)) continue;
    byId.set(variant.color_id, {
      id: variant.color_id,
      slug: variant.color_slug,
      name: variant.color_name,
      hex: variant.color_hex,
      hex_secondary: variant.color_hex_secondary,
      position: variant.color_position,
    });
  }
  return [...byId.values()].sort(
    (a, b) => a.position - b.position || a.name.localeCompare(b.name, 'es'),
  );
}

export { distinctColorRows };
