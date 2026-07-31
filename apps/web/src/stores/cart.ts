import type { CartValidateRequest, CartValidateResponse } from '@ritualee/shared';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import type { CartItem, PersistedCart, PriceChange } from '@/types/cart';
import { CART_SCHEMA_VERSION, CART_STORAGE_KEY, MAX_ITEM_QTY } from '@/types/cart';

/** `localStorage` no existe en SSR ni si el navegador lo bloquea. */
function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.productId === 'string' &&
    typeof item.variantId === 'string' &&
    typeof item.productSlug === 'string' &&
    typeof item.productName === 'string' &&
    (typeof item.sizeLabel === 'string' || item.sizeLabel === null) &&
    (typeof item.colorName === 'string' || item.colorName === null) &&
    typeof item.unitPriceCop === 'number' &&
    Number.isFinite(item.unitPriceCop) &&
    typeof item.qty === 'number' &&
    Number.isInteger(item.qty) &&
    item.qty >= 1 &&
    (typeof item.imageUrl === 'string' || item.imageUrl === null)
  );
}

/**
 * Lee el carrito persistido. Si la version no coincide o el JSON esta
 * corrupto, se descarta **en silencio**: un carrito ilegible nunca debe
 * romper la app (FE-7).
 */
function readPersistedCart(): CartItem[] {
  const storage = safeStorage();
  if (storage === null) return [];

  const raw = storage.getItem(CART_STORAGE_KEY);
  if (raw === null) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return [];

    const candidate = parsed as Partial<PersistedCart>;
    if (candidate.version !== CART_SCHEMA_VERSION || !Array.isArray(candidate.items)) {
      storage.removeItem(CART_STORAGE_KEY);
      return [];
    }

    return candidate.items.filter(isCartItem).map((item) => ({
      ...item,
      qty: clampQty(item.qty),
    }));
  } catch {
    storage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

function clampQty(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.min(MAX_ITEM_QTY, Math.max(1, Math.trunc(qty)));
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>(readPersistedCart());

  /** IDs de variante que la ultima revalidacion marco como no disponibles. */
  const unavailableVariantIds = ref<string[]>([]);
  const priceChanges = ref<PriceChange[]>([]);
  const validatedAt = ref<string | null>(null);

  const itemCount = computed(() => items.value.reduce((acc, item) => acc + item.qty, 0));

  const totalCop = computed(() =>
    items.value.reduce((acc, item) => acc + item.qty * item.unitPriceCop, 0),
  );

  const hasUnavailable = computed(() => unavailableVariantIds.value.length > 0);

  const isEmpty = computed(() => items.value.length === 0);

  function isUnavailable(variantId: string): boolean {
    return unavailableVariantIds.value.includes(variantId);
  }

  function persist(): void {
    const storage = safeStorage();
    if (storage === null) return;

    const payload: PersistedCart = {
      version: CART_SCHEMA_VERSION,
      items: items.value,
      updatedAt: new Date().toISOString(),
    };

    try {
      storage.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Cuota llena o modo privado: el carrito sigue vivo en memoria.
    }
  }

  /** Anade un item; si el `variantId` ya existe, suma cantidades (tope 99). */
  function add(item: CartItem): void {
    const existing = items.value.find((candidate) => candidate.variantId === item.variantId);

    if (existing === undefined) {
      items.value = [...items.value, { ...item, qty: clampQty(item.qty) }];
    } else {
      existing.qty = clampQty(existing.qty + item.qty);
      // El snapshot mas reciente gana: puede traer precio o imagen nuevos.
      existing.unitPriceCop = item.unitPriceCop;
      existing.productName = item.productName;
      existing.imageUrl = item.imageUrl;
    }

    persist();
  }

  function remove(variantId: string): void {
    items.value = items.value.filter((item) => item.variantId !== variantId);
    unavailableVariantIds.value = unavailableVariantIds.value.filter((id) => id !== variantId);
    priceChanges.value = priceChanges.value.filter((change) => change.variantId !== variantId);
    persist();
  }

  function setQty(variantId: string, qty: number): void {
    const item = items.value.find((candidate) => candidate.variantId === variantId);
    if (item === undefined) return;

    item.qty = clampQty(qty);
    persist();
  }

  function clear(): void {
    items.value = [];
    unavailableVariantIds.value = [];
    priceChanges.value = [];
    validatedAt.value = null;
    persist();
  }

  /** Quita de una sola vez todo lo que la revalidacion marco no disponible. */
  function removeUnavailable(): void {
    const unavailable = new Set(unavailableVariantIds.value);
    items.value = items.value.filter((item) => !unavailable.has(item.variantId));
    unavailableVariantIds.value = [];
    persist();
  }

  /** Cuerpo de `POST /cart/validate` construido desde el carrito actual. */
  function toValidateRequest(): CartValidateRequest {
    return {
      items: items.value.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        qty: item.qty,
      })),
    };
  }

  /**
   * Aplica la respuesta de `POST /cart/validate` (D2): refresca precios y
   * snapshot, y marca los items que ya no se pueden pedir.
   */
  function applyValidation(response: CartValidateResponse): void {
    const unavailable: string[] = [];
    const changes: PriceChange[] = [];

    for (const validated of response.items) {
      const item = items.value.find((candidate) => candidate.variantId === validated.variantId);
      if (item === undefined) continue;

      if (!validated.exists || !validated.available) {
        unavailable.push(item.variantId);
      }

      if (validated.currentPriceCop !== null && validated.currentPriceCop !== item.unitPriceCop) {
        changes.push({
          variantId: item.variantId,
          productName: validated.productName ?? item.productName,
          previousPriceCop: item.unitPriceCop,
          currentPriceCop: validated.currentPriceCop,
        });
        item.unitPriceCop = validated.currentPriceCop;
      }

      if (validated.productName !== null) item.productName = validated.productName;
      if (validated.productSlug !== null) item.productSlug = validated.productSlug;
      if (validated.sizeLabel !== null) item.sizeLabel = validated.sizeLabel;
      if (validated.colorName !== null) item.colorName = validated.colorName;
      if (validated.imageUrl !== null) item.imageUrl = validated.imageUrl;
    }

    unavailableVariantIds.value = unavailable;
    priceChanges.value = changes;
    validatedAt.value = new Date().toISOString();
    persist();
  }

  return {
    items,
    unavailableVariantIds,
    priceChanges,
    validatedAt,
    itemCount,
    totalCop,
    hasUnavailable,
    isEmpty,
    isUnavailable,
    add,
    remove,
    setQty,
    clear,
    removeUnavailable,
    toValidateRequest,
    applyValidation,
  };
});
