import type {
  AdminProductDetailDto,
  AdminProductListItemDto,
  AdminUserDto,
  CategoryDto,
  ColorDto,
  CreateProductInput,
  CreateVariantInput,
  LoginRequest,
  Paginated,
  ProductImageDto,
  ProductVariantDto,
  ReorderImagesInput,
  SizeDto,
  SizeGroup,
  SoldOutInput,
  UpdateImageInput,
  UpdateProductInput,
  UpdateVariantInput,
  UpsertCategoryInput,
  UpsertColorInput,
  UpsertSizeInput,
} from '@ritualee/shared';

import { http } from './http';

/** Un metodo por endpoint de `/api/v1/admin`, tipado con `@ritualee/shared`. */

// --- Autenticacion ---------------------------------------------------------

export function login(payload: LoginRequest): Promise<AdminUserDto> {
  return http.post<AdminUserDto>('/admin/auth/login', payload);
}

export function logout(): Promise<void> {
  return http.post<void>('/admin/auth/logout');
}

export function fetchMe(signal?: AbortSignal): Promise<AdminUserDto> {
  return http.get<AdminUserDto>('/admin/auth/me', { signal });
}

// --- Categorias ------------------------------------------------------------

export function fetchAdminCategories(signal?: AbortSignal): Promise<CategoryDto[]> {
  return http.get<CategoryDto[]>('/admin/categories', { signal });
}

export function createCategory(payload: UpsertCategoryInput): Promise<CategoryDto> {
  return http.post<CategoryDto>('/admin/categories', payload);
}

export function updateCategory(
  id: string,
  payload: Partial<UpsertCategoryInput>,
): Promise<CategoryDto> {
  return http.patch<CategoryDto>(`/admin/categories/${id}`, payload);
}

export function deleteCategory(id: string): Promise<void> {
  return http.delete(`/admin/categories/${id}`);
}

// --- Colores ---------------------------------------------------------------

export function fetchAdminColors(signal?: AbortSignal): Promise<ColorDto[]> {
  return http.get<ColorDto[]>('/admin/colors', { signal });
}

export function createColor(payload: UpsertColorInput): Promise<ColorDto> {
  return http.post<ColorDto>('/admin/colors', payload);
}

export function updateColor(id: string, payload: Partial<UpsertColorInput>): Promise<ColorDto> {
  return http.patch<ColorDto>(`/admin/colors/${id}`, payload);
}

export function deleteColor(id: string): Promise<void> {
  return http.delete(`/admin/colors/${id}`);
}

// --- Tallas ----------------------------------------------------------------

export interface AdminSizesQuery {
  /** Filtra por grupo exacto. */
  group?: SizeGroup;
  /** Devuelve las tallas del grupo de la categoria **mas** las `unica` (D9). */
  forCategory?: string;
}

export function fetchAdminSizes(
  query: AdminSizesQuery = {},
  signal?: AbortSignal,
): Promise<SizeDto[]> {
  return http.get<SizeDto[]>('/admin/sizes', { query: { ...query }, signal });
}

export function createSize(payload: UpsertSizeInput): Promise<SizeDto> {
  return http.post<SizeDto>('/admin/sizes', payload);
}

export function updateSize(id: string, payload: Partial<UpsertSizeInput>): Promise<SizeDto> {
  return http.patch<SizeDto>(`/admin/sizes/${id}`, payload);
}

export function deleteSize(id: string): Promise<void> {
  return http.delete(`/admin/sizes/${id}`);
}

// --- Productos -------------------------------------------------------------

export const PRODUCT_STATES = ['todos', 'publicados', 'borradores', 'agotados'] as const;
export type AdminProductState = (typeof PRODUCT_STATES)[number];

export function isAdminProductState(value: string): value is AdminProductState {
  return (PRODUCT_STATES as readonly string[]).includes(value);
}

export interface AdminProductsQuery {
  q?: string;
  categoryId?: string;
  estado?: AdminProductState;
  page?: number;
  pageSize?: number;
}

export function fetchAdminProducts(
  query: AdminProductsQuery = {},
  signal?: AbortSignal,
): Promise<Paginated<AdminProductListItemDto>> {
  return http.get<Paginated<AdminProductListItemDto>>('/admin/products', {
    query: { ...query },
    signal,
  });
}

export function fetchAdminProduct(
  id: string,
  signal?: AbortSignal,
): Promise<AdminProductDetailDto> {
  return http.get<AdminProductDetailDto>(`/admin/products/${id}`, { signal });
}

export function createProduct(payload: CreateProductInput): Promise<AdminProductDetailDto> {
  return http.post<AdminProductDetailDto>('/admin/products', payload);
}

export function updateProduct(
  id: string,
  payload: UpdateProductInput,
): Promise<AdminProductDetailDto> {
  return http.patch<AdminProductDetailDto>(`/admin/products/${id}`, payload);
}

export function deleteProduct(id: string): Promise<void> {
  return http.delete(`/admin/products/${id}`);
}

export function setProductSoldOut(
  id: string,
  payload: SoldOutInput,
): Promise<AdminProductDetailDto> {
  return http.patch<AdminProductDetailDto>(`/admin/products/${id}/sold-out`, payload);
}

// --- Variantes -------------------------------------------------------------

export function createVariant(
  productId: string,
  payload: CreateVariantInput,
): Promise<ProductVariantDto> {
  return http.post<ProductVariantDto>(`/admin/products/${productId}/variants`, payload);
}

export function updateVariant(
  variantId: string,
  payload: UpdateVariantInput,
): Promise<ProductVariantDto> {
  return http.patch<ProductVariantDto>(`/admin/variants/${variantId}`, payload);
}

export function setVariantSoldOut(
  variantId: string,
  payload: SoldOutInput,
): Promise<ProductVariantDto> {
  return http.patch<ProductVariantDto>(`/admin/variants/${variantId}/sold-out`, payload);
}

export function deleteVariant(variantId: string): Promise<void> {
  return http.delete(`/admin/variants/${variantId}`);
}

// --- Imagenes --------------------------------------------------------------

export function uploadImages(productId: string, files: File[]): Promise<ProductImageDto[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  return http.post<ProductImageDto[]>(`/admin/products/${productId}/images`, undefined, {
    formData,
  });
}

export function updateImage(imageId: string, payload: UpdateImageInput): Promise<ProductImageDto> {
  return http.patch<ProductImageDto>(`/admin/images/${imageId}`, payload);
}

export function reorderImages(
  productId: string,
  payload: ReorderImagesInput,
): Promise<ProductImageDto[]> {
  return http.put<ProductImageDto[]>(`/admin/products/${productId}/images/order`, payload);
}

export function deleteImage(imageId: string): Promise<void> {
  return http.delete(`/admin/images/${imageId}`);
}
