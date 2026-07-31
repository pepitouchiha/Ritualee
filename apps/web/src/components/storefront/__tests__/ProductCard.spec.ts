import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import ProductCard from '../ProductCard.vue';
import { makeImage, makeListItem } from '@/test/fixtures';

const globalStubs = { stubs: { RouterLink: { template: '<a><slot /></a>' } } };

describe('ProductCard (FE-5)', () => {
  it('formatea el precio con formatCop', () => {
    const wrapper = mount(ProductCard, {
      props: { product: makeListItem({ priceCop: 1_250_000 }) },
      global: globalStubs,
    });

    expect(wrapper.text()).toContain('$1.250.000');
  });

  it('no muestra el badge de agotado cuando hay stock', () => {
    const wrapper = mount(ProductCard, {
      props: { product: makeListItem({ isSoldOut: false }) },
      global: globalStubs,
    });

    expect(wrapper.text()).not.toContain('Agotado');
  });

  it('muestra el badge cuando isSoldOut efectivo es true', () => {
    const wrapper = mount(ProductCard, {
      props: { product: makeListItem({ isSoldOut: true }) },
      global: globalStubs,
    });

    expect(wrapper.get('.card__badge').text()).toBe('Agotado');
  });

  it('usa el alt de la imagen y carga en diferido', () => {
    const wrapper = mount(ProductCard, {
      props: { product: makeListItem({ primaryImage: makeImage({ alt: 'Bata rosa palo' }) }) },
      global: globalStubs,
    });

    const image = wrapper.get('img');
    expect(image.attributes('alt')).toBe('Bata rosa palo');
    expect(image.attributes('loading')).toBe('lazy');
  });

  it('no renderiza <img> si el producto no tiene imagen principal', () => {
    const wrapper = mount(ProductCard, {
      props: { product: makeListItem({ primaryImage: null }) },
      global: globalStubs,
    });

    expect(wrapper.find('img').exists()).toBe(false);
  });

  it('lista los colores disponibles para lectores de pantalla', () => {
    const wrapper = mount(ProductCard, {
      props: { product: makeListItem() },
      global: globalStubs,
    });

    expect(wrapper.text()).toContain('Rosa palo');
    expect(wrapper.text()).toContain('Marfil');
  });
});
