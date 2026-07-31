import type { SizeDto } from '@ritualee/shared';
import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import VariantsEditor from '../VariantsEditor.vue';
import * as adminService from '@/services/admin.service';
import { ApiClientError } from '@/services/http';
import { MARFIL, ROSA_PALO, TALLA_37, TALLA_L, TALLA_M, TALLA_UNICA } from '@/test/fixtures';

/**
 * D9: el select de talla NUNCA debe ofrecer «37» al editar una pijama, ni
 * «XL» al editar unas pantuflas. La talla Única sí, siempre.
 */
const ROPA_SIZES: SizeDto[] = [TALLA_M, TALLA_L, TALLA_UNICA];
const CALZADO_SIZES: SizeDto[] = [TALLA_37, TALLA_UNICA];

function mountEditor(sizes: SizeDto[], categorySizeGroup: 'ropa' | 'calzado') {
  vi.spyOn(adminService, 'fetchAdminSizes').mockResolvedValue(sizes);

  return mount(VariantsEditor, {
    props: {
      productId: 'prod-1',
      categoryId: 'cat-1',
      categorySizeGroup,
      colors: [ROSA_PALO, MARFIL],
      variants: [],
    },
  });
}

describe('VariantsEditor — filtrado de tallas por grupo (FE-12 / D9)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('pide las tallas por categoría, no la lista global', async () => {
    const spy = vi.spyOn(adminService, 'fetchAdminSizes').mockResolvedValue(ROPA_SIZES);

    mount(VariantsEditor, {
      props: {
        productId: 'prod-1',
        categoryId: 'cat-pijamas',
        categorySizeGroup: 'ropa',
        colors: [ROSA_PALO],
        variants: [],
      },
    });
    await flushPromises();

    expect(spy).toHaveBeenCalledWith({ forCategory: 'cat-pijamas' }, expect.any(AbortSignal));
  });

  it('en una categoría de ropa ofrece M, L y Única, y NO la 37', async () => {
    const wrapper = mountEditor([...ROPA_SIZES, TALLA_37], 'ropa');
    await flushPromises();

    const options = wrapper
      .get('#nueva-talla')
      .findAll('option')
      .map((option) => option.text());

    expect(options).toContain('Talla M');
    expect(options).toContain('Talla L');
    expect(options).toContain('Única');
    // Red de seguridad en cliente con isSizeAllowedForCategory().
    expect(options).not.toContain('Talla 37');
  });

  it('en una categoría de calzado ofrece 37 y Única, y NO la M', async () => {
    const wrapper = mountEditor([...CALZADO_SIZES, TALLA_M], 'calzado');
    await flushPromises();

    const options = wrapper
      .get('#nueva-talla')
      .findAll('option')
      .map((option) => option.text());

    expect(options).toContain('Talla 37');
    expect(options).toContain('Única');
    expect(options).not.toContain('Talla M');
  });

  it('agrupa las tallas en optgroups con etiqueta legible', async () => {
    const wrapper = mountEditor(ROPA_SIZES, 'ropa');
    await flushPromises();

    const labels = wrapper
      .get('#nueva-talla')
      .findAll('optgroup')
      .map((group) => group.attributes('label'));

    expect(labels).toEqual(['Ropa', 'Talla única']);
  });

  it('sin categoría seleccionada explica que hay que elegir una', () => {
    const wrapper = mount(VariantsEditor, {
      props: {
        productId: 'prod-1',
        categoryId: null,
        categorySizeGroup: null,
        colors: [ROSA_PALO],
        variants: [],
      },
    });

    expect(wrapper.text()).toContain('Elige una categoría para ver las tallas disponibles.');
    expect(wrapper.find('#nueva-talla').exists()).toBe(false);
  });

  it('distingue «fallo al cargar tallas» de «no hay tallas» y ofrece reintentar', async () => {
    const spy = vi
      .spyOn(adminService, 'fetchAdminSizes')
      .mockRejectedValue(new ApiClientError('INTERNAL_ERROR', 'Se cayó la conexión.', 0));

    const wrapper = mount(VariantsEditor, {
      props: {
        productId: 'prod-1',
        categoryId: 'cat-1',
        categorySizeGroup: 'ropa',
        colors: [ROSA_PALO],
        variants: [],
      },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('No pudimos cargar las tallas');
    expect(wrapper.text()).toContain('Se cayó la conexión.');
    // Lo importante: NO se afirma que la categoría se haya quedado sin tallas.
    expect(wrapper.text()).not.toContain('no tiene ninguna talla compatible');

    spy.mockResolvedValue(ROPA_SIZES);
    const retry = wrapper.findAll('button').find((button) => button.text() === 'Reintentar');
    await retry?.trigger('click');
    await flushPromises();

    expect(wrapper.text()).not.toContain('No pudimos cargar las tallas');
    expect(wrapper.get('#nueva-talla').findAll('option').length).toBeGreaterThan(1);
  });

  it('cancela la petición anterior al cambiar de categoría', async () => {
    const signals: (AbortSignal | undefined)[] = [];
    vi.spyOn(adminService, 'fetchAdminSizes').mockImplementation((_query, signal) => {
      signals.push(signal);
      return Promise.resolve(ROPA_SIZES);
    });

    const wrapper = mount(VariantsEditor, {
      props: {
        productId: 'prod-1',
        categoryId: 'cat-a',
        categorySizeGroup: 'ropa' as const,
        colors: [ROSA_PALO],
        variants: [],
      },
    });
    await wrapper.setProps({ categoryId: 'cat-b' });
    await flushPromises();

    expect(signals).toHaveLength(2);
    // La primera se aborta: gana la última pedida, no la última en llegar.
    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);
  });

  it('sin producto guardado avisa de que hay que guardarlo primero', () => {
    const wrapper = mount(VariantsEditor, {
      props: {
        productId: null,
        categoryId: 'cat-1',
        categorySizeGroup: 'ropa',
        colors: [ROSA_PALO],
        variants: [],
      },
    });

    expect(wrapper.text()).toContain('Guarda el producto primero');
  });
});
