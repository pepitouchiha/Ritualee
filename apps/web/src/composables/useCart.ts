import type { ProductDetailDto, ProductVariantDto } from '@ritualee/shared';
import type { WhatsAppLineItem } from '@ritualee/shared';
import { storeToRefs } from 'pinia';
import { computed } from 'vue';

import { useCartStore } from '@/stores/cart';
import type { CartItem } from '@/types/cart';

/**
 * Convierte un producto + variante en el snapshot que guarda el carrito (D3).
 * Vive aqui, y no en cada vista, para que el detalle de producto y el carrito
 * construyan exactamente la misma forma.
 */
export function toCartItem(
  product: ProductDetailDto,
  variant: ProductVariantDto,
  qty: number,
): CartItem {
  const imageForColor = product.images.find((image) => image.colorId === variant.color.id);
  const image = imageForColor ?? product.images[0] ?? null;

  return {
    productId: product.id,
    variantId: variant.id,
    productSlug: product.slug,
    productName: product.name,
    sizeLabel: variant.size.label,
    colorName: variant.color.name,
    unitPriceCop: product.priceCop,
    qty,
    imageUrl: image === null ? null : image.thumbUrl,
  };
}

/** Traduce el carrito al formato que consume el builder de `@ritualee/shared`. */
export function toWhatsAppLineItems(items: readonly CartItem[]): WhatsAppLineItem[] {
  return items.map((item) => ({
    productName: item.productName,
    sizeLabel: item.sizeLabel,
    colorName: item.colorName,
    qty: item.qty,
    unitPriceCop: item.unitPriceCop,
  }));
}

/** Azucar sobre el store para las vistas del storefront. */
export function useCart() {
  const store = useCartStore();
  const { items, itemCount, totalCop, hasUnavailable, isEmpty, priceChanges } = storeToRefs(store);

  const lineItems = computed(() => toWhatsAppLineItems(items.value));

  return {
    store,
    items,
    itemCount,
    totalCop,
    hasUnavailable,
    isEmpty,
    priceChanges,
    lineItems,
    add: store.add,
    remove: store.remove,
    setQty: store.setQty,
    clear: store.clear,
    isUnavailable: store.isUnavailable,
  };
}
