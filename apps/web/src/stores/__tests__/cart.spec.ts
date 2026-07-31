import type { CartValidateResponse } from '@ritualee/shared';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { useCartStore } from '@/stores/cart';
import { makeCartItem } from '@/test/fixtures';
import { CART_STORAGE_KEY } from '@/types/cart';

describe('store del carrito (FE-7)', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it('añade un item y calcula el total', () => {
    const cart = useCartStore();
    cart.add(makeCartItem());

    expect(cart.items).toHaveLength(1);
    expect(cart.itemCount).toBe(2);
    expect(cart.totalCop).toBe(378_000);
    expect(cart.isEmpty).toBe(false);
  });

  it('suma cantidades cuando el variantId ya existe, en vez de duplicar', () => {
    const cart = useCartStore();
    cart.add(makeCartItem({ qty: 2 }));
    cart.add(makeCartItem({ qty: 3 }));

    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]?.qty).toBe(5);
    expect(cart.itemCount).toBe(5);
  });

  it('respeta el tope de 99 al sumar duplicados', () => {
    const cart = useCartStore();
    cart.add(makeCartItem({ qty: 90 }));
    cart.add(makeCartItem({ qty: 40 }));

    expect(cart.items[0]?.qty).toBe(99);
  });

  it('recorta la cantidad al rango 1..99 en setQty', () => {
    const cart = useCartStore();
    cart.add(makeCartItem({ qty: 1 }));

    cart.setQty('var-m-rosa', 500);
    expect(cart.items[0]?.qty).toBe(99);

    cart.setQty('var-m-rosa', 0);
    expect(cart.items[0]?.qty).toBe(1);

    cart.setQty('var-m-rosa', 3.9);
    expect(cart.items[0]?.qty).toBe(3);
  });

  it('ignora setQty de una variante que no está en el carrito', () => {
    const cart = useCartStore();
    cart.add(makeCartItem({ qty: 1 }));
    cart.setQty('inexistente', 5);

    expect(cart.items[0]?.qty).toBe(1);
  });

  it('elimina items y vacía el carrito', () => {
    const cart = useCartStore();
    cart.add(makeCartItem());
    cart.add(makeCartItem({ variantId: 'var-l-rosa', qty: 1 }));

    cart.remove('var-m-rosa');
    expect(cart.items).toHaveLength(1);

    cart.clear();
    expect(cart.isEmpty).toBe(true);
    expect(cart.totalCop).toBe(0);
  });

  it('recalcula el total con varias líneas', () => {
    const cart = useCartStore();
    cart.add(makeCartItem({ qty: 2, unitPriceCop: 189_000 }));
    cart.add(makeCartItem({ variantId: 'var-x', qty: 1, unitPriceCop: 89_000 }));

    expect(cart.totalCop).toBe(467_000);
  });

  // --- Persistencia --------------------------------------------------------

  it('persiste en localStorage con la clave y el formato esperados', () => {
    const cart = useCartStore();
    cart.add(makeCartItem());

    const raw = localStorage.getItem(CART_STORAGE_KEY);
    expect(raw).not.toBeNull();

    const parsed = JSON.parse(raw ?? '{}') as { version: number; items: unknown[] };
    expect(parsed.version).toBe(1);
    expect(parsed.items).toHaveLength(1);
  });

  it('recupera el carrito tras una recarga simulada', () => {
    const first = useCartStore();
    first.add(makeCartItem({ qty: 3 }));

    // Nueva instancia de Pinia = nueva carga de la app.
    setActivePinia(createPinia());
    const restored = useCartStore();

    expect(restored.items).toHaveLength(1);
    expect(restored.items[0]?.qty).toBe(3);
    expect(restored.totalCop).toBe(567_000);
  });

  it('descarta en silencio un JSON corrupto, sin lanzar', () => {
    localStorage.setItem(CART_STORAGE_KEY, '{esto no es json');

    setActivePinia(createPinia());
    expect(() => useCartStore()).not.toThrow();
    expect(useCartStore().items).toEqual([]);
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it('descarta el carrito si la versión del esquema no coincide', () => {
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({ version: 99, items: [makeCartItem()], updatedAt: '2026-01-01' }),
    );

    setActivePinia(createPinia());
    expect(useCartStore().items).toEqual([]);
  });

  it('descarta los items con forma inválida y conserva los buenos', () => {
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        items: [makeCartItem(), { productId: 'x' }, null, 42],
        updatedAt: '2026-01-01',
      }),
    );

    setActivePinia(createPinia());
    expect(useCartStore().items).toHaveLength(1);
  });

  // --- applyValidation (D2) ------------------------------------------------

  it('actualiza precios y registra el cambio', () => {
    const cart = useCartStore();
    cart.add(makeCartItem({ qty: 1, unitPriceCop: 189_000 }));

    const response: CartValidateResponse = {
      items: [
        {
          productId: 'prod-1',
          variantId: 'var-m-rosa',
          exists: true,
          available: true,
          productName: 'Bata Satín Aurora',
          productSlug: 'bata-satin-aurora',
          sizeLabel: 'M',
          colorName: 'Rosa palo',
          currentPriceCop: 199_000,
          imageUrl: null,
        },
      ],
    };

    cart.applyValidation(response);

    expect(cart.items[0]?.unitPriceCop).toBe(199_000);
    expect(cart.totalCop).toBe(199_000);
    expect(cart.priceChanges).toEqual([
      {
        variantId: 'var-m-rosa',
        productName: 'Bata Satín Aurora',
        previousPriceCop: 189_000,
        currentPriceCop: 199_000,
      },
    ]);
    expect(cart.hasUnavailable).toBe(false);
  });

  it('marca como no disponibles los items que ya no existen o están agotados', () => {
    const cart = useCartStore();
    cart.add(makeCartItem({ variantId: 'var-a', qty: 1 }));
    cart.add(makeCartItem({ variantId: 'var-b', qty: 1 }));

    cart.applyValidation({
      items: [
        {
          productId: 'prod-1',
          variantId: 'var-a',
          exists: false,
          available: false,
          productName: null,
          productSlug: null,
          sizeLabel: null,
          colorName: null,
          currentPriceCop: null,
          imageUrl: null,
        },
        {
          productId: 'prod-1',
          variantId: 'var-b',
          exists: true,
          available: false,
          productName: 'Bata Satín Aurora',
          productSlug: 'bata-satin-aurora',
          sizeLabel: 'M',
          colorName: 'Rosa palo',
          currentPriceCop: 189_000,
          imageUrl: null,
        },
      ],
    });

    expect(cart.hasUnavailable).toBe(true);
    expect(cart.isUnavailable('var-a')).toBe(true);
    expect(cart.isUnavailable('var-b')).toBe(true);

    cart.removeUnavailable();
    expect(cart.items).toEqual([]);
    expect(cart.hasUnavailable).toBe(false);
  });

  it('ignora items validados que ya no están en el carrito', () => {
    const cart = useCartStore();
    cart.add(makeCartItem({ variantId: 'var-a', qty: 1 }));

    expect(() =>
      cart.applyValidation({
        items: [
          {
            productId: 'prod-9',
            variantId: 'fantasma',
            exists: false,
            available: false,
            productName: null,
            productSlug: null,
            sizeLabel: null,
            colorName: null,
            currentPriceCop: null,
            imageUrl: null,
          },
        ],
      }),
    ).not.toThrow();

    expect(cart.hasUnavailable).toBe(false);
  });

  it('construye el cuerpo de POST /cart/validate desde el carrito', () => {
    const cart = useCartStore();
    cart.add(makeCartItem({ variantId: 'var-a', qty: 2 }));

    expect(cart.toValidateRequest()).toEqual({
      items: [{ productId: 'prod-1', variantId: 'var-a', qty: 2 }],
    });
  });
});
