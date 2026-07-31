import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import CartLineItem from '../CartLineItem.vue';
import { makeCartItem } from '@/test/fixtures';

const globalStubs = { stubs: { RouterLink: { template: '<a><slot /></a>' } } };

describe('CartLineItem (FE-9)', () => {
  it('muestra precio unitario y subtotal formateados', () => {
    const wrapper = mount(CartLineItem, {
      props: { item: makeCartItem({ qty: 2, unitPriceCop: 189_000 }) },
      global: globalStubs,
    });

    expect(wrapper.text()).toContain('$189.000 c/u');
    expect(wrapper.get('.line__subtotal').text()).toBe('$378.000');
  });

  it('junta talla y color con separador', () => {
    const wrapper = mount(CartLineItem, {
      props: { item: makeCartItem() },
      global: globalStubs,
    });

    expect(wrapper.get('.line__attributes').text()).toBe('M · Rosa palo');
  });

  it('omite la línea de atributos si no hay talla ni color', () => {
    const wrapper = mount(CartLineItem, {
      props: { item: makeCartItem({ sizeLabel: null, colorName: null }) },
      global: globalStubs,
    });

    expect(wrapper.find('.line__attributes').exists()).toBe(false);
  });

  it('emite update:qty al subir la cantidad', async () => {
    const wrapper = mount(CartLineItem, {
      props: { item: makeCartItem({ qty: 2 }) },
      global: globalStubs,
    });

    const buttons = wrapper.findAll('.stepper__button');
    await buttons[1]?.trigger('click');

    expect(wrapper.emitted('update:qty')?.at(-1)).toEqual([3]);
  });

  it('emite update:qty al bajar la cantidad', async () => {
    const wrapper = mount(CartLineItem, {
      props: { item: makeCartItem({ qty: 2 }) },
      global: globalStubs,
    });

    await wrapper.findAll('.stepper__button')[0]?.trigger('click');

    expect(wrapper.emitted('update:qty')?.at(-1)).toEqual([1]);
  });

  it('no permite bajar de 1', () => {
    const wrapper = mount(CartLineItem, {
      props: { item: makeCartItem({ qty: 1 }) },
      global: globalStubs,
    });

    expect(wrapper.findAll('.stepper__button')[0]?.attributes('disabled')).toBeDefined();
  });

  it('emite remove al pulsar «Quitar»', async () => {
    const wrapper = mount(CartLineItem, {
      props: { item: makeCartItem() },
      global: globalStubs,
    });

    await wrapper.get('.line__remove').trigger('click');

    expect(wrapper.emitted('remove')).toHaveLength(1);
  });

  it('avisa cuando el ítem ya no está disponible', () => {
    const wrapper = mount(CartLineItem, {
      props: { item: makeCartItem(), unavailable: true },
      global: globalStubs,
    });

    expect(wrapper.classes()).toContain('line--unavailable');
    expect(wrapper.get('.line__alert').text()).toContain('Ya no está disponible');
  });
});
