import type { ProductDetailDto, ProductVariantDto } from '@ritualee/shared';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import VariantSelector from '../VariantSelector.vue';
import { MARFIL, ROSA_PALO, TALLA_M, makeProductDetail, makeVariant } from '@/test/fixtures';

/**
 * Fixture por defecto (ver `makeProductDetail`): 2 colores x 3 tallas.
 *   S -> Rosa ok, Marfil ok
 *   M -> Rosa ok, Marfil AGOTADA
 *   L -> Rosa ok, Marfil NO EXISTE
 */
function mountSelector(product: Partial<ProductDetailDto> = {}) {
  return mount(VariantSelector, { props: { product: makeProductDetail(product) } });
}

type Wrapper = ReturnType<typeof mountSelector>;

const colorButton = (wrapper: Wrapper, name: string) =>
  wrapper.findAll('.selector__color').find((button) => button.text().includes(name));

const sizeButton = (wrapper: Wrapper, code: string) =>
  wrapper.findAll('.picker__option').find((button) => button.text().trim().startsWith(code));

/** Ultima variante emitida (`null` incluido). */
function lastEmitted(wrapper: Wrapper): ProductVariantDto | null | undefined {
  const emitted = wrapper.emitted('update:variant');
  return emitted?.at(-1)?.[0] as ProductVariantDto | null | undefined;
}

describe('VariantSelector (FE-6)', () => {
  it('emite la variante cuando color y talla forman una combinación disponible', async () => {
    const wrapper = mountSelector();

    await colorButton(wrapper, 'Rosa palo')?.trigger('click');
    await sizeButton(wrapper, 'M')?.trigger('click');

    expect(lastEmitted(wrapper)).toMatchObject({ id: 'var-m-rosa' });
  });

  it('deshabilita y tacha la combinación agotada (M · Marfil)', async () => {
    const wrapper = mountSelector();

    await colorButton(wrapper, 'Marfil')?.trigger('click');

    const size = sizeButton(wrapper, 'M');
    expect(size?.attributes('disabled')).toBeDefined();
    expect(size?.attributes('aria-disabled')).toBe('true');
    expect(size?.classes()).toContain('picker__option--sold-out');
  });

  it('deshabilita la talla que no existe para el color elegido (L · Marfil)', async () => {
    const wrapper = mountSelector();

    await colorButton(wrapper, 'Marfil')?.trigger('click');

    const size = sizeButton(wrapper, 'L');
    expect(size?.attributes('disabled')).toBeDefined();
    expect(size?.classes()).not.toContain('picker__option--sold-out');
  });

  it('emite null cuando la combinación seleccionada está agotada', async () => {
    const wrapper = mountSelector();

    // Se elige primero la talla (sin color todavia no hay nada deshabilitado) y
    // luego el color, para llegar de verdad a una variante agotada.
    await sizeButton(wrapper, 'M')?.trigger('click');
    await colorButton(wrapper, 'Marfil')?.trigger('click');

    // La variante existe y esta seleccionada, pero no es pedible.
    expect(wrapper.emitted('update:variant')).toBeTruthy();
    expect(lastEmitted(wrapper)).toBeNull();
    expect(wrapper.text()).toContain('Esa combinación está agotada');
  });

  it('limpia la talla si deja de existir al cambiar de color, y emite null', async () => {
    const wrapper = mountSelector();

    await colorButton(wrapper, 'Rosa palo')?.trigger('click');
    await sizeButton(wrapper, 'L')?.trigger('click');
    expect(lastEmitted(wrapper)).toMatchObject({ id: 'var-l-rosa' });

    // Marfil no tiene talla L: el color SI es elegible y es la talla la que se
    // limpia, en vez de bloquear el cambio de color.
    expect(colorButton(wrapper, 'Marfil')?.attributes('disabled')).toBeUndefined();
    await colorButton(wrapper, 'Marfil')?.trigger('click');

    const pressed = wrapper
      .findAll('.picker__option')
      .filter((button) => button.attributes('aria-pressed') === 'true');
    expect(pressed).toHaveLength(0);
    expect(lastEmitted(wrapper)).toBeNull();
    expect(wrapper.text()).toContain('Elige color y talla para continuar');
  });

  it('conserva la talla si sí existe en el color nuevo', async () => {
    const wrapper = mountSelector();

    await colorButton(wrapper, 'Rosa palo')?.trigger('click');
    await sizeButton(wrapper, 'S')?.trigger('click');
    await colorButton(wrapper, 'Marfil')?.trigger('click');

    expect(sizeButton(wrapper, 'S')?.attributes('aria-pressed')).toBe('true');
    expect(lastEmitted(wrapper)).toMatchObject({ id: 'var-s-marfil' });
  });

  it('apaga el color que no tiene ninguna variante disponible en ninguna talla', () => {
    const wrapper = mountSelector({
      colors: [ROSA_PALO, MARFIL],
      sizes: [TALLA_M],
      variants: [
        makeVariant({ id: 'var-m-rosa', size: TALLA_M, color: ROSA_PALO }),
        makeVariant({ id: 'var-m-marfil', size: TALLA_M, color: MARFIL, isSoldOut: true }),
      ],
    });

    expect(colorButton(wrapper, 'Marfil')?.attributes('disabled')).toBeDefined();
    expect(colorButton(wrapper, 'Rosa palo')?.attributes('disabled')).toBeUndefined();
  });

  it('usa botones con aria-pressed, accesibles por teclado', async () => {
    const wrapper = mountSelector();
    const color = colorButton(wrapper, 'Rosa palo');

    expect(color?.element.tagName).toBe('BUTTON');
    expect(color?.attributes('aria-pressed')).toBe('false');

    await color?.trigger('click');
    expect(colorButton(wrapper, 'Rosa palo')?.attributes('aria-pressed')).toBe('true');
  });

  it('con el producto agotado (efectivo) apaga todo el bloque', () => {
    const wrapper = mountSelector({ isSoldOut: true });

    expect(wrapper.text()).toContain('Agotado');
    expect(wrapper.get('fieldset').attributes('disabled')).toBeDefined();
  });
});
