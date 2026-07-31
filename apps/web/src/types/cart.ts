import type { CopAmount } from '@ritualee/shared';

/**
 * Snapshot denormalizado del carrito (D3 del plan).
 *
 * Se guardan nombre, talla, color, precio e imagen ademas de los IDs para que
 * el carrito se renderice sin red y sobreviva a que un producto se
 * despublique. `POST /cart/validate` corrige despues lo que haya cambiado.
 */
export interface CartItem {
  productId: string;
  variantId: string;
  productSlug: string;
  productName: string;
  sizeLabel: string | null;
  colorName: string | null;
  unitPriceCop: CopAmount;
  qty: number;
  imageUrl: string | null;
}

/** Formato exacto de `localStorage`, clave `ritualee.cart.v1`. */
export interface PersistedCart {
  version: 1;
  items: CartItem[];
  updatedAt: string;
}

/** Cambio de precio detectado al revalidar; alimenta el banner del carrito. */
export interface PriceChange {
  variantId: string;
  productName: string;
  previousPriceCop: CopAmount;
  currentPriceCop: CopAmount;
}

export const CART_STORAGE_KEY = 'ritualee.cart.v1';
export const CART_SCHEMA_VERSION = 1;
export const MAX_ITEM_QTY = 99;
