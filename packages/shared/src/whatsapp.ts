/**
 * Constructor del mensaje de pedido por WhatsApp.
 *
 * Todo lo de este archivo es **dominio puro**: sin `window`, sin `document`,
 * sin `Intl`. Asi se testea en Node con vitest y el resultado es identico en
 * el navegador (seccion «Especificacion del constructor del mensaje de
 * WhatsApp» del plan).
 */
import { formatCop } from './money.js';

export interface WhatsAppLineItem {
  productName: string;
  sizeLabel: string | null;
  colorName: string | null;
  qty: number; // entero >= 1
  unitPriceCop: number; // entero >= 0
}

export interface BuildMessageOptions {
  greeting?: string; // default DEFAULT_GREETING
  signature?: string | null; // default DEFAULT_SIGNATURE; null => sin firma
  compact?: boolean; // default false
}

export const DEFAULT_GREETING = 'Hola, quiero comprar los siguientes productos:';
export const DEFAULT_SIGNATURE = 'Pedido armado desde la tienda en línea de Ritualeé.';
export const MAX_URL_LENGTH = 1900;

/** Modo con el que se construyo la URL de checkout. */
export type WhatsAppMessageMode = 'full' | 'compact' | 'truncated';

export interface WhatsAppCheckoutUrl {
  url: string;
  message: string;
  truncated: boolean;
  mode: WhatsAppMessageMode;
}

/** Prefijo exacto de las sublineas del modo `full`: tres espacios + «- ». */
const SUB_LINE_PREFIX = '   - ';

/** Guion largo U+2014, separador de segmentos del modo `compact`. */
const EM_DASH = '—';

/** Un texto opcional solo cuenta si trae contenido real. */
function present(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

/** `'Talla: M | Color: Rosa palo'`, o `null` si no hay ni talla ni color. */
function describeAttributes(item: WhatsAppLineItem): string | null {
  const parts: string[] = [];
  if (present(item.sizeLabel)) parts.push(`Talla: ${item.sizeLabel}`);
  if (present(item.colorName)) parts.push(`Color: ${item.colorName}`);
  return parts.length > 0 ? parts.join(' | ') : null;
}

/** `'M/Rosa palo'`, `'M'`, `'Rosa palo'`, o `null` si faltan ambos. */
function describeAttributesCompact(item: WhatsAppLineItem): string | null {
  const parts: string[] = [];
  if (present(item.sizeLabel)) parts.push(item.sizeLabel);
  if (present(item.colorName)) parts.push(item.colorName);
  return parts.length > 0 ? parts.join('/') : null;
}

function subtotalOf(item: WhatsAppLineItem): number {
  return item.qty * item.unitPriceCop;
}

function sumTotal(items: readonly WhatsAppLineItem[]): number {
  return items.reduce((acc, item) => acc + subtotalOf(item), 0);
}

function assertNotEmpty(items: readonly WhatsAppLineItem[]): void {
  if (items.length === 0) {
    throw new Error('El carrito está vacío');
  }
}

/** Modo `full`: bloque de lineas por item y firma opcional al final. */
function renderFull(
  items: readonly WhatsAppLineItem[],
  greeting: string,
  signature: string | null,
): string {
  const lines: string[] = [greeting, ''];

  items.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.productName}`);
    const attributes = describeAttributes(item);
    if (attributes !== null) {
      lines.push(`${SUB_LINE_PREFIX}${attributes}`);
    }
    const unit = formatCop(item.unitPriceCop);
    const subtotal = formatCop(subtotalOf(item));
    lines.push(`${SUB_LINE_PREFIX}Cantidad: ${item.qty} x ${unit} = ${subtotal}`);
    lines.push('');
  });

  lines.push(`Total: ${formatCop(sumTotal(items))}`);

  if (present(signature)) {
    lines.push('', signature);
  }

  return lines.join('\n');
}

/**
 * Modo `compact`: un item por linea y sin firma.
 *
 * `total` se recibe aparte porque en modo `truncated` los items mostrados son
 * un subconjunto pero el total debe reflejar el carrito **completo**.
 * `note` es la coletilla de truncado, que va **antes** de la linea `Total`.
 */
function renderCompact(
  items: readonly WhatsAppLineItem[],
  greeting: string,
  total: number,
  note: string | null,
): string {
  const lines: string[] = [greeting, ''];

  items.forEach((item, index) => {
    const attributes = describeAttributesCompact(item);
    const attributeSegment = attributes === null ? '' : ` ${EM_DASH} ${attributes}`;
    const subtotal = formatCop(subtotalOf(item));
    lines.push(
      `${index + 1}. ${item.productName}${attributeSegment} ${EM_DASH} x${item.qty} ${EM_DASH} ${subtotal}`,
    );
  });

  if (note !== null) {
    lines.push(note);
  }

  lines.push('', `Total: ${formatCop(total)}`);

  return lines.join('\n');
}

function truncationNote(omitted: number): string {
  return `(+${omitted} producto(s) más, te paso el detalle por aquí)`;
}

/**
 * Construye el texto del pedido. Separador de linea `\n` (LF), sin espacios
 * finales en ninguna linea.
 *
 * @throws Error('El carrito está vacío') si `items` viene vacio. La UI nunca
 * debe llamarlo con el carrito vacio: el CTA esta deshabilitado.
 */
export function buildWhatsAppMessage(
  items: readonly WhatsAppLineItem[],
  options?: BuildMessageOptions,
): string {
  assertNotEmpty(items);

  const greeting = options?.greeting ?? DEFAULT_GREETING;
  const signature = options?.signature === undefined ? DEFAULT_SIGNATURE : options.signature;

  return options?.compact === true
    ? renderCompact(items, greeting, sumTotal(items), null)
    : renderFull(items, greeting, signature);
}

/**
 * Deja el numero en digitos puros, listos para `wa.me`.
 *
 * `'+57 300 123 4567'` -> `'573001234567'`.
 *
 * @throws Error('Número de WhatsApp inválido') si no cumple `/^[1-9]\d{7,14}$/`.
 */
export function normalizeWhatsAppPhone(raw: string): string {
  const digits = String(raw ?? '')
    .replace(/\D/g, '')
    .replace(/^0+/, '');
  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    throw new Error('Número de WhatsApp inválido');
  }
  return digits;
}

/**
 * URL oficial de WhatsApp con el mensaje precargado.
 *
 * Se usa `encodeURIComponent` y **jamas** `URLSearchParams`: este ultimo
 * codifica el espacio como `+` y WhatsApp lo muestra literal en el chat
 * (riesgo R4 del plan). Con `encodeURIComponent` el espacio queda `%20` y el
 * salto de linea `%0A`, que WhatsApp renderiza como salto real.
 */
export function buildWhatsAppUrl(phone: string, message: string): string {
  return `https://wa.me/${normalizeWhatsAppPhone(phone)}?text=${encodeURIComponent(message)}`;
}

/**
 * Construye la URL final respetando `MAX_URL_LENGTH`, de forma determinista:
 *
 * 1. Modo `full`. Si cabe, listo.
 * 2. Si no, modo `compact`. Si cabe, listo.
 * 3. Si sigue sin caber, en modo `compact` se van quitando items desde el
 *    final, uno a uno, hasta que quepa la URL con la coletilla. Siempre queda
 *    al menos un item; el `Total` sigue siendo el del carrito completo.
 */
export function buildWhatsAppCheckoutUrl(
  phone: string,
  items: readonly WhatsAppLineItem[],
  options?: BuildMessageOptions,
): WhatsAppCheckoutUrl {
  assertNotEmpty(items);

  const greeting = options?.greeting ?? DEFAULT_GREETING;
  const signature = options?.signature === undefined ? DEFAULT_SIGNATURE : options.signature;
  const total = sumTotal(items);

  if (options?.compact !== true) {
    const fullMessage = renderFull(items, greeting, signature);
    const fullUrl = buildWhatsAppUrl(phone, fullMessage);
    if (fullUrl.length <= MAX_URL_LENGTH) {
      return { url: fullUrl, message: fullMessage, truncated: false, mode: 'full' };
    }
  }

  const compactMessage = renderCompact(items, greeting, total, null);
  const compactUrl = buildWhatsAppUrl(phone, compactMessage);
  if (compactUrl.length <= MAX_URL_LENGTH) {
    return { url: compactUrl, message: compactMessage, truncated: false, mode: 'compact' };
  }

  let kept = items.length - 1;
  let message = compactMessage;
  let url = compactUrl;

  while (kept >= 1) {
    message = renderCompact(
      items.slice(0, kept),
      greeting,
      total,
      truncationNote(items.length - kept),
    );
    url = buildWhatsAppUrl(phone, message);
    if (url.length <= MAX_URL_LENGTH) break;
    kept -= 1;
  }

  // Caso imposible con los limites de longitud de nombre de la BD: ni con un
  // solo item cabe. Se devuelve igual, con ese unico item.
  return { url, message, truncated: true, mode: 'truncated' };
}
