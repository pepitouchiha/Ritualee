import type {
  CategoryDto,
  Paginated,
  ProductDetailDto,
  ProductListItemDto,
} from '@ritualee/shared';

import { http } from './http';

/** Valores admitidos por `GET /products?sort=` segun el contrato. */
export const PRODUCT_SORTS = [
  'destacados',
  'recientes',
  'precio_asc',
  'precio_desc',
  'nombre',
] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number];

export function isProductSort(value: string): value is ProductSort {
  return (PRODUCT_SORTS as readonly string[]).includes(value);
}

export interface ProductQuery {
  category?: string;
  q?: string;
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
  soloDisponibles?: boolean;
}

/** `GET /api/v1/categories` — solo activas, no paginado. */
export function fetchCategories(signal?: AbortSignal): Promise<CategoryDto[]> {
  return http.get<CategoryDto[]>('/categories', { signal });
}

/** `GET /api/v1/products` */
export function fetchProducts(
  query: ProductQuery = {},
  signal?: AbortSignal,
): Promise<Paginated<ProductListItemDto>> {
  return http.get<Paginated<ProductListItemDto>>('/products', { query: { ...query }, signal });
}

/** `GET /api/v1/products/:slug` */
export function fetchProductBySlug(slug: string, signal?: AbortSignal): Promise<ProductDetailDto> {
  return http.get<ProductDetailDto>(`/products/${encodeURIComponent(slug)}`, { signal });
}
