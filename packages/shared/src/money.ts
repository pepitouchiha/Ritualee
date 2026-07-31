/**
 * Formato de moneda colombiana. Dominio puro: sin DOM, sin `Intl`.
 *
 * D5 del plan — `formatCop` se implementa con una regex de agrupacion de
 * miles y NO con `Intl.NumberFormat`, porque el resultado debe ser
 * byte-a-byte determinista entre Node y navegador y entre versiones de ICU
 * (`es-CO` puede producir espacios duros U+00A0 que ensucian la URL de
 * WhatsApp).
 */

/**
 * Formatea un entero de pesos colombianos: `189000` -> `'$189.000'`.
 *
 * Los decimales no existen en la practica comercial en COP (D4), asi que el
 * valor se redondea al entero mas cercano antes de agrupar.
 */
export function formatCop(value: number): string {
  const negative = value < 0;
  const n = Math.round(Math.abs(value));
  const grouped = n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negative ? '-' : ''}$${grouped}`;
}
