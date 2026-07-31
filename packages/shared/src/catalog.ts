/**
 * Tipos de catalogo publico y regla D9 (grupos de talla).
 * Transcrito del plan `docs/plan/01-catalogo-y-pedido-whatsapp.md`
 * (secciones «Contrato de API» y D9). No desviarse de estos nombres.
 */

export type CopAmount = number; // entero, pesos colombianos, sin decimales

export type SizeGroup = 'ropa' | 'calzado' | 'unica';
export type CategorySizeGroup = Exclude<SizeGroup, 'unica'>;

/**
 * Regla D9. Unica implementacion en todo el repo; backend y frontend la
 * importan, nadie la duplica.
 *
 * Una talla es valida para un producto si comparte grupo con su categoria,
 * o si es 'unica' (grupo transversal, disponible para toda categoria).
 */
export function isSizeAllowedForCategory(
  sizeGroup: SizeGroup,
  categoryGroup: CategorySizeGroup,
): boolean {
  return sizeGroup === 'unica' || sizeGroup === categoryGroup;
}

export interface CategoryDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sizeGroup: CategorySizeGroup;
  position: number;
  /**
   * Una categoria inactiva no aparece en el catalogo publico.
   * `GET /api/v1/categories` solo devuelve activas (aqui siempre `true`);
   * `GET /api/v1/admin/categories` devuelve todas, y este campo es lo que
   * permite al panel distinguirlas.
   */
  isActive: boolean;
  productCount: number; // solo productos publicados
}

export interface ColorDto {
  id: string;
  slug: string;
  name: string;
  hex: string;
  hexSecondary: string | null;
  position: number;
}

export interface SizeDto {
  id: string;
  code: string;
  label: string;
  sizeGroup: SizeGroup;
  position: number;
}

export interface ProductImageDto {
  id: string;
  url: string; // absoluta, ej. http://localhost:3000/uploads/products/.../x.webp
  thumbUrl: string;
  alt: string;
  width: number;
  height: number;
  position: number;
  colorId: string | null;
}

export interface ProductVariantDto {
  id: string;
  size: SizeDto;
  color: ColorDto;
  sku: string | null;
  isSoldOut: boolean; // bandera propia de la variante
  position: number;
}

export interface ProductListItemDto {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  priceCop: CopAmount;
  isSoldOut: boolean; // EFECTIVO (ver regla de disponibilidad D1)
  category: Pick<CategoryDto, 'id' | 'slug' | 'name'>;
  primaryImage: ProductImageDto | null;
  colors: ColorDto[]; // colores distintos con al menos una variante
}

export interface ProductDetailDto extends Omit<ProductListItemDto, 'primaryImage'> {
  description: string | null;
  composition: string | null;
  careInstructions: string | null;
  images: ProductImageDto[]; // ordenadas por position asc
  variants: ProductVariantDto[]; // ordenadas por size.position, color.position
  sizes: SizeDto[]; // tallas distintas presentes en las variantes
  createdAt: string; // ISO 8601
  updatedAt: string;
}

export interface StoreConfigDto {
  storeName: string; // 'Ritualee'
  currency: 'COP';
  whatsappPhone: string; // solo digitos con indicativo, ej. '573001234567'
  whatsappGreeting: string; // 'Hola, quiero comprar los siguientes productos:'
}

// --- POST /api/v1/cart/validate (D2: solo lectura, no persiste nada) -------

export interface CartValidateRequest {
  items: Array<{ productId: string; variantId: string; qty: number }>; // 1..50 items, qty 1..99
}

export interface CartValidatedItemDto {
  productId: string;
  variantId: string;
  exists: boolean; // el producto y la variante siguen existiendo y publicados
  available: boolean; // exists && regla de disponibilidad D1
  productName: string | null;
  productSlug: string | null;
  sizeLabel: string | null;
  colorName: string | null;
  currentPriceCop: CopAmount | null;
  imageUrl: string | null;
}

export interface CartValidateResponse {
  items: CartValidatedItemDto[]; // mismo orden que la peticion
}
