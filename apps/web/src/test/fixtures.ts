import type {
  CategoryDto,
  ColorDto,
  ProductDetailDto,
  ProductImageDto,
  ProductListItemDto,
  ProductVariantDto,
  SizeDto,
} from '@ritualee/shared';

import type { CartItem } from '@/types/cart';

/**
 * Datos de prueba tipados con `@ritualee/shared`.
 *
 * Mientras la API no exista, esta es tambien la referencia de la forma exacta
 * que el storefront espera del backend: si el contrato cambia, estos objetos
 * dejan de compilar.
 */

export const ROSA_PALO: ColorDto = {
  id: 'color-rosa',
  slug: 'rosa-palo',
  name: 'Rosa palo',
  hex: '#dfb1be',
  hexSecondary: null,
  position: 1,
};

export const MARFIL: ColorDto = {
  id: 'color-marfil',
  slug: 'marfil',
  name: 'Marfil',
  hex: '#f4efe9',
  hexSecondary: null,
  position: 0,
};

export const TALLA_S: SizeDto = {
  id: 'size-s',
  code: 'S',
  label: 'Talla S',
  sizeGroup: 'ropa',
  position: 0,
};

export const TALLA_M: SizeDto = {
  id: 'size-m',
  code: 'M',
  label: 'Talla M',
  sizeGroup: 'ropa',
  position: 1,
};

export const TALLA_L: SizeDto = {
  id: 'size-l',
  code: 'L',
  label: 'Talla L',
  sizeGroup: 'ropa',
  position: 2,
};

export const TALLA_37: SizeDto = {
  id: 'size-37',
  code: '37',
  label: 'Talla 37',
  sizeGroup: 'calzado',
  position: 22,
};

export const TALLA_UNICA: SizeDto = {
  id: 'size-u',
  code: 'U',
  label: 'Única',
  sizeGroup: 'unica',
  position: 90,
};

export const CATEGORIA_PIJAMAS: CategoryDto = {
  id: 'cat-pijamas',
  slug: 'pijamas',
  name: 'Pijamas',
  description: null,
  sizeGroup: 'ropa',
  position: 0,
  isActive: true,
  productCount: 3,
};

export function makeImage(overrides: Partial<ProductImageDto> = {}): ProductImageDto {
  return {
    id: 'img-1',
    url: 'http://localhost:3000/uploads/products/p1/a.webp',
    thumbUrl: 'http://localhost:3000/uploads/products/p1/a-thumb.webp',
    alt: 'Bata de satín sobre fondo claro',
    width: 1600,
    height: 2000,
    position: 0,
    colorId: null,
    ...overrides,
  };
}

export function makeVariant(overrides: Partial<ProductVariantDto> = {}): ProductVariantDto {
  return {
    id: 'var-1',
    size: TALLA_M,
    color: ROSA_PALO,
    sku: null,
    isSoldOut: false,
    position: 0,
    ...overrides,
  };
}

export function makeListItem(overrides: Partial<ProductListItemDto> = {}): ProductListItemDto {
  return {
    id: 'prod-1',
    slug: 'bata-satin-aurora',
    name: 'Bata Satín Aurora',
    shortDescription: 'Satín ligero con caída fluida.',
    priceCop: 189_000,
    isSoldOut: false,
    category: {
      id: CATEGORIA_PIJAMAS.id,
      slug: CATEGORIA_PIJAMAS.slug,
      name: CATEGORIA_PIJAMAS.name,
    },
    primaryImage: makeImage(),
    colors: [ROSA_PALO, MARFIL],
    ...overrides,
  };
}

/**
 * Producto de 2 colores x 3 tallas que cubre a la vez los tres casos del
 * selector, sin que ninguno tape a los demas:
 *
 *   |       | Rosa palo | Marfil        |
 *   | S     | ok        | ok            |  <- Marfil es elegible
 *   | M     | ok        | AGOTADA       |  <- combinacion tachada
 *   | L     | ok        | no existe     |  <- al pasar a Marfil, L se limpia
 */
export function makeProductDetail(overrides: Partial<ProductDetailDto> = {}): ProductDetailDto {
  const variants: ProductVariantDto[] = [
    makeVariant({ id: 'var-s-rosa', size: TALLA_S, color: ROSA_PALO }),
    makeVariant({ id: 'var-s-marfil', size: TALLA_S, color: MARFIL }),
    makeVariant({ id: 'var-m-rosa', size: TALLA_M, color: ROSA_PALO }),
    makeVariant({ id: 'var-m-marfil', size: TALLA_M, color: MARFIL, isSoldOut: true }),
    makeVariant({ id: 'var-l-rosa', size: TALLA_L, color: ROSA_PALO }),
  ];

  return {
    ...makeListItem(),
    description: 'Bata de satín con cinturón a juego.',
    composition: '100% satín de poliéster',
    careInstructions: 'Lavar a mano en agua fría.',
    images: [makeImage()],
    variants,
    sizes: [TALLA_S, TALLA_M, TALLA_L],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    ...overrides,
  };
}

export function makeCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    productId: 'prod-1',
    variantId: 'var-m-rosa',
    productSlug: 'bata-satin-aurora',
    productName: 'Bata Satín Aurora',
    sizeLabel: 'M',
    colorName: 'Rosa palo',
    unitPriceCop: 189_000,
    qty: 2,
    imageUrl: null,
    ...overrides,
  };
}
