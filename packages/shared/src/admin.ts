/**
 * DTOs de escritura y de lectura del panel de administracion.
 * Transcrito del plan `docs/plan/01-catalogo-y-pedido-whatsapp.md`
 * (seccion «Endpoints de administracion»). No desviarse de estos nombres.
 */
import type {
  CategorySizeGroup,
  ProductImageDto,
  ProductListItemDto,
  ProductVariantDto,
  SizeGroup,
} from './catalog.js';

export interface AdminUserDto {
  id: string;
  email: string;
  displayName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpsertCategoryInput {
  name: string;
  slug?: string;
  description?: string | null;
  sizeGroup: CategorySizeGroup; // obligatorio al crear
  position?: number;
  isActive?: boolean;
}

export interface UpsertColorInput {
  name: string;
  slug?: string;
  hex: string;
  hexSecondary?: string | null;
  position?: number;
}

export interface UpsertSizeInput {
  code: string;
  label: string;
  sizeGroup: SizeGroup; // obligatorio al crear
  position?: number;
}

// El detalle del 409 INCOMPATIBLE_SIZE_GROUP es `IncompatibleVariantDetail`,
// definido en api.ts.

export interface CreateProductInput {
  categoryId: string;
  name: string;
  slug?: string;
  shortDescription?: string | null;
  description?: string | null;
  composition?: string | null;
  careInstructions?: string | null;
  priceCop: number;
  isPublished?: boolean;
  isSoldOut?: boolean;
  position?: number;
}

export type UpdateProductInput = Partial<CreateProductInput>;

export interface CreateVariantInput {
  sizeId: string;
  colorId: string;
  sku?: string | null;
  isSoldOut?: boolean;
  position?: number;
}

export type UpdateVariantInput = Partial<Omit<CreateVariantInput, 'sizeId' | 'colorId'>> & {
  sizeId?: string;
  colorId?: string;
};

export interface SoldOutInput {
  isSoldOut: boolean;
}

export interface UpdateImageInput {
  alt?: string;
  position?: number;
  colorId?: string | null;
}

export interface ReorderImagesInput {
  imageIds: string[]; // orden final completo
}

// Vista de administracion: incluye no publicados y banderas crudas
export interface AdminProductListItemDto extends Omit<ProductListItemDto, 'isSoldOut'> {
  isPublished: boolean;
  isSoldOut: boolean; // bandera CRUDA del producto, no la efectiva
  effectiveSoldOut: boolean; // la efectiva, para el semaforo de la tabla
  variantCount: number;
  imageCount: number;
  position: number;
  updatedAt: string;
}

export interface AdminProductDetailDto extends AdminProductListItemDto {
  shortDescription: string | null;
  description: string | null;
  composition: string | null;
  careInstructions: string | null;
  images: ProductImageDto[];
  variants: ProductVariantDto[];
  categoryId: string;
  createdAt: string;
}
