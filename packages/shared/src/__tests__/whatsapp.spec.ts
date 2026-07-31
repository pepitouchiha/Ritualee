import { describe, expect, it } from 'vitest';

import {
  buildWhatsAppCheckoutUrl,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  DEFAULT_GREETING,
  DEFAULT_SIGNATURE,
  MAX_URL_LENGTH,
  normalizeWhatsAppPhone,
} from '../whatsapp.js';
import type { WhatsAppLineItem } from '../whatsapp.js';

const PHONE = '573001234567';

const BATA: WhatsAppLineItem = {
  productName: 'Bata Satín Aurora',
  sizeLabel: 'M',
  colorName: 'Rosa palo',
  qty: 2,
  unitPriceCop: 189_000,
};

const PANTUFLAS: WhatsAppLineItem = {
  productName: 'Pantuflas Nube',
  sizeLabel: 'Única',
  colorName: 'Marfil',
  qty: 1,
  unitPriceCop: 89_000,
};

/**
 * Mensaje canonico del plan, escrito linea a linea para que ningun editor ni
 * formateador pueda alterar la indentacion de las sublineas.
 */
const CANONICAL_MESSAGE = [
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
].join('\n');

function makeItems(
  count: number,
  namePrefix = 'Pijama de satin manga larga modelo',
): WhatsAppLineItem[] {
  return Array.from({ length: count }, (_, index) => ({
    productName: `${namePrefix} ${index + 1}`,
    sizeLabel: 'M',
    colorName: 'Rosa palo',
    qty: 1,
    unitPriceCop: 189_000,
  }));
}

describe('buildWhatsAppMessage — modo full', () => {
  it('reproduce el mensaje canonico caracter por caracter', () => {
    const message = buildWhatsAppMessage([BATA, PANTUFLAS]);

    expect(message).toBe(CANONICAL_MESSAGE);
    expect([...message]).toEqual([...CANONICAL_MESSAGE]);
    expect(message.length).toBe(CANONICAL_MESSAGE.length);
  });

  it('usa el saludo y la firma por defecto', () => {
    const message = buildWhatsAppMessage([BATA]);

    expect(message.startsWith(`${DEFAULT_GREETING}\n\n`)).toBe(true);
    expect(message.endsWith(`\n\n${DEFAULT_SIGNATURE}`)).toBe(true);
  });

  it('separa con LF y nunca con CRLF', () => {
    expect(buildWhatsAppMessage([BATA, PANTUFLAS])).not.toContain('\r');
  });

  it('no deja espacios al final de ninguna linea', () => {
    const lines = buildWhatsAppMessage([BATA, PANTUFLAS]).split('\n');
    for (const line of lines) {
      expect(line).toBe(line.replace(/[ \t]+$/, ''));
    }
  });

  it('usa exactamente tres espacios + «- » como prefijo de sublinea', () => {
    const lines = buildWhatsAppMessage([BATA]).split('\n');
    expect(lines).toContain('   - Talla: M | Color: Rosa palo');
    expect(lines).toContain('   - Cantidad: 2 x $189.000 = $378.000');
  });

  it('omite la talla cuando es null y deja solo el color', () => {
    const message = buildWhatsAppMessage([{ ...BATA, sizeLabel: null }]);

    expect(message).toContain('   - Color: Rosa palo');
    expect(message).not.toContain('Talla:');
  });

  it('omite el color cuando es null y deja solo la talla', () => {
    const message = buildWhatsAppMessage([{ ...BATA, colorName: null }]);

    expect(message).toContain('   - Talla: M');
    expect(message).not.toContain('Color:');
  });

  it('omite la sublinea entera cuando faltan talla y color', () => {
    const message = buildWhatsAppMessage([{ ...BATA, sizeLabel: null, colorName: null }]);

    expect(message).toBe(
      [
        DEFAULT_GREETING,
        '',
        '1. Bata Satín Aurora',
        '   - Cantidad: 2 x $189.000 = $378.000',
        '',
        'Total: $378.000',
        '',
        DEFAULT_SIGNATURE,
      ].join('\n'),
    );
  });

  it('trata las cadenas vacias o en blanco como ausentes', () => {
    const message = buildWhatsAppMessage([{ ...BATA, sizeLabel: '   ', colorName: '' }]);

    expect(message).not.toContain('Talla:');
    expect(message).not.toContain('Color:');
  });

  it('numera los items en el orden recibido', () => {
    const message = buildWhatsAppMessage([PANTUFLAS, BATA]);

    expect(message).toContain('1. Pantuflas Nube');
    expect(message).toContain('2. Bata Satín Aurora');
    expect(message.indexOf('1. Pantuflas Nube')).toBeLessThan(message.indexOf('2. Bata'));
  });

  it('deja exactamente una linea en blanco entre items', () => {
    expect(buildWhatsAppMessage([BATA, PANTUFLAS])).not.toContain('\n\n\n');
  });

  it('suma qty * unitPriceCop de todos los items en el total', () => {
    const message = buildWhatsAppMessage([BATA, PANTUFLAS, { ...PANTUFLAS, qty: 3 }]);

    // 2*189000 + 1*89000 + 3*89000 = 734000
    expect(message).toContain('Total: $734.000');
  });

  it('termina en la linea del total cuando la firma es null', () => {
    const message = buildWhatsAppMessage([BATA], { signature: null });

    expect(message.endsWith('Total: $378.000')).toBe(true);
    expect(message).not.toContain(DEFAULT_SIGNATURE);
  });

  it('termina en la linea del total cuando la firma es cadena vacia', () => {
    const message = buildWhatsAppMessage([BATA], { signature: '' });

    expect(message.endsWith('Total: $378.000')).toBe(true);
  });

  it('acepta saludo y firma personalizados', () => {
    const message = buildWhatsAppMessage([BATA], {
      greeting: '¡Hola Ritualeé!',
      signature: 'Gracias.',
    });

    expect(message.startsWith('¡Hola Ritualeé!\n\n')).toBe(true);
    expect(message.endsWith('\n\nGracias.')).toBe(true);
  });

  it('lanza con el carrito vacio', () => {
    expect(() => buildWhatsAppMessage([])).toThrow('El carrito está vacío');
  });
});

describe('buildWhatsAppMessage — modo compact', () => {
  it('pone un item por linea, sin linea en blanco entre ellos y sin firma', () => {
    const message = buildWhatsAppMessage([BATA, PANTUFLAS], { compact: true });

    expect(message).toBe(
      [
        DEFAULT_GREETING,
        '',
        '1. Bata Satín Aurora — M/Rosa palo — x2 — $378.000',
        '2. Pantuflas Nube — Única/Marfil — x1 — $89.000',
        '',
        'Total: $467.000',
      ].join('\n'),
    );
    expect(message).not.toContain(DEFAULT_SIGNATURE);
  });

  it('usa el guion largo U+2014 como separador', () => {
    const message = buildWhatsAppMessage([BATA], { compact: true });

    expect(message).toContain('—');
    expect(message).not.toContain(' - ');
  });

  it('usa solo la talla si no hay color', () => {
    const message = buildWhatsAppMessage([{ ...BATA, colorName: null }], { compact: true });

    expect(message).toContain('1. Bata Satín Aurora — M — x2 — $378.000');
  });

  it('usa solo el color si no hay talla', () => {
    const message = buildWhatsAppMessage([{ ...BATA, sizeLabel: null }], { compact: true });

    expect(message).toContain('1. Bata Satín Aurora — Rosa palo — x2 — $378.000');
  });

  it('omite el segmento y su separador si faltan talla y color', () => {
    const message = buildWhatsAppMessage([{ ...BATA, sizeLabel: null, colorName: null }], {
      compact: true,
    });

    expect(message).toContain('1. Bata Satín Aurora — x2 — $378.000');
  });

  it('lanza con el carrito vacio', () => {
    expect(() => buildWhatsAppMessage([], { compact: true })).toThrow('El carrito está vacío');
  });
});

describe('normalizeWhatsAppPhone', () => {
  it.each([
    ['+57 300 123 4567', '573001234567'],
    ['573001234567', '573001234567'],
    ['(57) 300-123-4567', '573001234567'],
    ['57 300 123 4567', '573001234567'],
    ['0573001234567', '573001234567'],
  ])('normaliza %s -> %s', (raw, expected) => {
    expect(normalizeWhatsAppPhone(raw)).toBe(expected);
  });

  it.each([
    ['', 'vacio'],
    ['   ', 'solo espacios'],
    ['abc', 'sin digitos'],
    ['1234567', 'demasiado corto (7 digitos)'],
    ['1234567890123456', 'demasiado largo (16 digitos)'],
    ['000000000000', 'solo ceros'],
    ['+57-abc', 'sin digitos suficientes'],
  ])('lanza con %s (%s)', (raw) => {
    expect(() => normalizeWhatsAppPhone(raw)).toThrow('Número de WhatsApp inválido');
  });

  it('acepta los bordes de longitud validos', () => {
    expect(normalizeWhatsAppPhone('12345678')).toBe('12345678'); // 8 digitos
    expect(normalizeWhatsAppPhone('123456789012345')).toBe('123456789012345'); // 15 digitos
  });
});

describe('buildWhatsAppUrl', () => {
  it('usa el dominio wa.me y el parametro text', () => {
    const url = buildWhatsAppUrl('+57 300 123 4567', 'Hola');

    expect(url).toBe('https://wa.me/573001234567?text=Hola');
  });

  it('codifica los saltos de linea como %0A', () => {
    const url = buildWhatsAppUrl(PHONE, 'a\nb');

    expect(url).toContain('%0A');
    expect(url).not.toContain('%0D'); // nada de CRLF
  });

  it('codifica los espacios como %20 y nunca como +', () => {
    const url = buildWhatsAppUrl(PHONE, buildWhatsAppMessage([BATA, PANTUFLAS]));

    expect(url).toContain('%20');
    // R4: `URLSearchParams` codificaria el espacio como `+` y WhatsApp lo
    // mostraria literal en el chat.
    expect(url).not.toContain('+');
  });

  it('propaga el error de un telefono invalido', () => {
    expect(() => buildWhatsAppUrl('123', 'Hola')).toThrow('Número de WhatsApp inválido');
  });
});

describe('buildWhatsAppCheckoutUrl', () => {
  it('devuelve modo full cuando el mensaje completo cabe', () => {
    const result = buildWhatsAppCheckoutUrl(PHONE, [BATA, PANTUFLAS]);

    expect(result.mode).toBe('full');
    expect(result.truncated).toBe(false);
    expect(result.message).toBe(CANONICAL_MESSAGE);
    expect(result.url).toBe(`https://wa.me/${PHONE}?text=${encodeURIComponent(CANONICAL_MESSAGE)}`);
    expect(result.url.length).toBeLessThanOrEqual(MAX_URL_LENGTH);
  });

  it('respeta el modo compacto pedido explicitamente', () => {
    const result = buildWhatsAppCheckoutUrl(PHONE, [BATA, PANTUFLAS], { compact: true });

    expect(result.mode).toBe('compact');
    expect(result.truncated).toBe(false);
    expect(result.message).toBe(buildWhatsAppMessage([BATA, PANTUFLAS], { compact: true }));
  });

  it('cae a modo compact cuando el full se pasa del limite', () => {
    // 10 items de la fixture: URL full de 2056 caracteres (no cabe) y
    // compacta de 1406 (si cabe).
    const items = makeItems(10);

    // Precondiciones explicitas: si la fixture se queda corta, el test
    // dejaria de probar lo que dice probar.
    expect(buildWhatsAppUrl(PHONE, buildWhatsAppMessage(items)).length).toBeGreaterThan(
      MAX_URL_LENGTH,
    );
    expect(
      buildWhatsAppUrl(PHONE, buildWhatsAppMessage(items, { compact: true })).length,
    ).toBeLessThanOrEqual(MAX_URL_LENGTH);

    const result = buildWhatsAppCheckoutUrl(PHONE, items);

    expect(result.mode).toBe('compact');
    expect(result.truncated).toBe(false);
    expect(result.url.length).toBeLessThanOrEqual(MAX_URL_LENGTH);
    expect(result.message).toContain('Total: $1.890.000');
  });

  it('trunca desde el final conservando el total del carrito completo', () => {
    const items = makeItems(40);

    // Precondicion: ni el full ni el compacto caben.
    expect(
      buildWhatsAppUrl(PHONE, buildWhatsAppMessage(items, { compact: true })).length,
    ).toBeGreaterThan(MAX_URL_LENGTH);

    const result = buildWhatsAppCheckoutUrl(PHONE, items);

    expect(result.mode).toBe('truncated');
    expect(result.truncated).toBe(true);
    expect(result.url.length).toBeLessThanOrEqual(MAX_URL_LENGTH);

    // El total refleja los 40 items, no los mostrados.
    expect(result.message).toContain('Total: $7.560.000');

    const shown = result.message.split('\n').filter((line) => /^\d+\. /.test(line));
    expect(shown.length).toBeGreaterThanOrEqual(1);
    expect(shown.length).toBeLessThan(items.length);

    const omitted = items.length - shown.length;
    expect(result.message).toContain(`(+${omitted} producto(s) más, te paso el detalle por aquí)`);
  });

  it('pone la coletilla justo antes de la linea del total', () => {
    const result = buildWhatsAppCheckoutUrl(PHONE, makeItems(40));
    const lines = result.message.split('\n');
    const noteIndex = lines.findIndex((line) => line.startsWith('(+'));
    const totalIndex = lines.findIndex((line) => line.startsWith('Total: '));

    expect(noteIndex).toBeGreaterThan(-1);
    expect(noteIndex).toBeLessThan(totalIndex);
  });

  it('conserva al menos un item aunque no quepa', () => {
    const enorme: WhatsAppLineItem = {
      productName: 'X'.repeat(3_000),
      sizeLabel: 'M',
      colorName: 'Rosa palo',
      qty: 1,
      unitPriceCop: 189_000,
    };

    const result = buildWhatsAppCheckoutUrl(PHONE, [enorme]);

    expect(result.mode).toBe('truncated');
    expect(result.truncated).toBe(true);
    expect(result.url.length).toBeGreaterThan(MAX_URL_LENGTH); // caso imposible en produccion
    expect(result.message).toContain('1. XXX');
  });

  it('es determinista: dos llamadas identicas producen la misma URL', () => {
    const items = makeItems(40);

    expect(buildWhatsAppCheckoutUrl(PHONE, items)).toEqual(buildWhatsAppCheckoutUrl(PHONE, items));
  });

  it('nunca introduce un + como separador de palabras', () => {
    for (const count of [2, 9, 40]) {
      expect(buildWhatsAppCheckoutUrl(PHONE, makeItems(count)).url).not.toContain('+');
    }
  });

  it('lanza con el carrito vacio', () => {
    expect(() => buildWhatsAppCheckoutUrl(PHONE, [])).toThrow('El carrito está vacío');
  });
});
