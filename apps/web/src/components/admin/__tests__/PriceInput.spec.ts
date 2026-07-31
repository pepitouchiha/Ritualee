import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import PriceInput from '../PriceInput.vue';

function mountInput(modelValue = 0) {
  return mount(PriceInput, { props: { modelValue }, attachTo: document.body });
}

/** Simula escribir: fija valor y caret como haría el navegador, y dispara input. */
async function type(
  wrapper: ReturnType<typeof mountInput>,
  value: string,
  caret = value.length,
): Promise<HTMLInputElement> {
  const input = wrapper.get('input').element as HTMLInputElement;
  input.value = value;
  input.setSelectionRange(caret, caret);
  await wrapper.get('input').trigger('input');
  return input;
}

describe('PriceInput (FE-12)', () => {
  it('agrupa los miles al escribir y emite un entero', async () => {
    const wrapper = mountInput(0);
    const input = await type(wrapper, '189000');

    expect(input.value).toBe('189.000');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([189_000]);
  });

  it('deja el caret donde estaba, contando dígitos y no caracteres', async () => {
    const wrapper = mountInput(0);

    // «18900» + caret al final -> «18.900»: el punto insertado a la izquierda
    // desplaza el índice absoluto, pero el caret sigue tras 5 dígitos.
    const input = await type(wrapper, '18900');

    expect(input.value).toBe('18.900');
    expect(input.selectionStart).toBe(6);
  });

  it('mantiene el caret al editar por el medio', async () => {
    const wrapper = mountInput(189_000);

    // Caret tras «1234» en «1234567» -> se reformatea a «1.234.567» y el caret
    // debe quedar tras el cuarto dígito, es decir en el índice 5.
    const input = await type(wrapper, '1234567', 4);

    expect(input.value).toBe('1.234.567');
    expect(input.selectionStart).toBe(5);
  });

  it('permite vaciar el campo en vez de repintar un 0 imborrable', async () => {
    const wrapper = mountInput(189_000);
    const input = await type(wrapper, '');

    expect(input.value).toBe('');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([0]);
  });

  it('descarta decimales, signos y letras', async () => {
    const wrapper = mountInput(0);
    const input = await type(wrapper, '-12a3,45');

    expect(input.value).toBe('12.345');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([12_345]);
  });
});
