import { buildWhatsAppCheckoutUrl } from '@ritualee/shared';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';

import WhatsAppCheckoutButton from '../WhatsAppCheckoutButton.vue';
import { useWhatsAppCheckout } from '@/composables/useWhatsAppCheckout';
import { makeCartItem } from '@/test/fixtures';
import type { CartItem } from '@/types/cart';

const PHONE = '573001234567';

const ITEMS: CartItem[] = [
  makeCartItem({
    variantId: 'var-1',
    productName: 'Bata Satín Aurora',
    sizeLabel: 'M',
    colorName: 'Rosa palo',
    qty: 2,
    unitPriceCop: 189_000,
  }),
  makeCartItem({
    variantId: 'var-2',
    productName: 'Pantuflas Nube',
    sizeLabel: 'Única',
    colorName: 'Marfil',
    qty: 1,
    unitPriceCop: 89_000,
  }),
];

/**
 * Host minimo que conecta el composable con el componente, como en CartView.
 * `pending` se lee de un ref para poder observar la transicion.
 */
const Host = defineComponent({
  props: {
    items: { type: Array as () => CartItem[], required: true },
    hasUnavailable: { type: Boolean, default: false },
    pending: { type: Boolean, default: false },
  },
  setup(props) {
    const { checkout } = useWhatsAppCheckout(
      () => props.items,
      () => PHONE,
      { hasUnavailable: () => props.hasUnavailable, pending: () => props.pending },
    );
    return () =>
      h(WhatsAppCheckoutButton, {
        url: checkout.value.url,
        disabled: checkout.value.disabled,
        reason: checkout.value.reason,
      });
  },
});

function mountHost(items: CartItem[], hasUnavailable = false, pending = false) {
  return mount(Host, { props: { items, hasUnavailable, pending } });
}

describe('WhatsAppCheckoutButton (FE-9)', () => {
  it('renderiza un ancla con el href EXACTO de wa.me', () => {
    setActivePinia(createPinia());
    const wrapper = mountHost(ITEMS);

    const expected =
      'https://wa.me/573001234567?text=' +
      encodeURIComponent(
        [
          'Hola, quiero comprar los siguientes productos:',
          '',
          '1. Bata Satín Aurora',
          '   - Talla: M | Color: Rosa palo',
          '   - Cantidad: 2 x $189.000 = $378.000',
          '',
          '2. Pantuflas Nube',
          '   - Talla: Única | Color: Marfil',
          '   - Cantidad: 1 x $89.000 = $89.000',
          '',
          'Total: $467.000',
          '',
          'Pedido armado desde la tienda en línea de Ritualeé.',
        ].join('\n'),
      );

    const anchor = wrapper.get('a');
    expect(anchor.attributes('href')).toBe(expected);

    // Y coincide con lo que produce el builder compartido.
    expect(anchor.attributes('href')).toBe(
      buildWhatsAppCheckoutUrl(PHONE, [
        {
          productName: 'Bata Satín Aurora',
          sizeLabel: 'M',
          colorName: 'Rosa palo',
          qty: 2,
          unitPriceCop: 189_000,
        },
        {
          productName: 'Pantuflas Nube',
          sizeLabel: 'Única',
          colorName: 'Marfil',
          qty: 1,
          unitPriceCop: 89_000,
        },
      ]).url,
    );
  });

  it('abre en pestaña nueva de forma segura', () => {
    setActivePinia(createPinia());
    const anchor = mountHost(ITEMS).get('a');

    expect(anchor.attributes('target')).toBe('_blank');
    expect(anchor.attributes('rel')).toBe('noopener noreferrer');
  });

  it('el href no contiene «+» como separador de palabras (R4)', () => {
    setActivePinia(createPinia());
    expect(mountHost(ITEMS).get('a').attributes('href')).not.toContain('+');
  });

  it('con un ítem no disponible renderiza <button disabled> y ningún ancla', () => {
    setActivePinia(createPinia());
    const wrapper = mountHost(ITEMS, true);

    expect(wrapper.find('a').exists()).toBe(false);
    const button = wrapper.get('button');
    expect(button.attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('Quita los productos agotados para continuar.');
  });

  it('queda deshabilitado mientras el carrito no está revalidado (D2)', () => {
    setActivePinia(createPinia());
    const wrapper = mountHost(ITEMS, false, true);

    // R1/R2: no se puede pedir con un precio de localStorage sin confirmar ni
    // con el teléfono placeholder mientras GET /config sigue en vuelo.
    expect(wrapper.find('a').exists()).toBe(false);
    expect(wrapper.get('button').attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('Confirmando precios…');
  });

  it('vuelve a habilitarse en cuanto deja de estar pendiente', async () => {
    setActivePinia(createPinia());
    const wrapper = mountHost(ITEMS, false, true);

    expect(wrapper.find('a').exists()).toBe(false);

    await wrapper.setProps({ pending: false });

    expect(wrapper.get('a').attributes('href')).toContain('https://wa.me/573001234567?text=');
  });

  it('con el carrito vacío queda deshabilitado y lo explica', () => {
    setActivePinia(createPinia());
    const wrapper = mountHost([]);

    expect(wrapper.find('a').exists()).toBe(false);
    expect(wrapper.get('button').attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('Tu carrito está vacío.');
  });

  it('emite «checkout» al hacer clic sin bloquear la navegación', async () => {
    const wrapper = mount(WhatsAppCheckoutButton, {
      props: { url: 'https://wa.me/573001234567?text=hola' },
    });

    await wrapper.get('a').trigger('click');

    expect(wrapper.emitted('checkout')).toHaveLength(1);
  });
});
