import type { WhatsAppMessageMode } from '@ritualee/shared';
import { buildWhatsAppCheckoutUrl } from '@ritualee/shared';
import type { MaybeRefOrGetter } from 'vue';
import { computed, toValue } from 'vue';

import { toWhatsAppLineItems } from '@/composables/useCart';
import type { CartItem } from '@/types/cart';

export interface WhatsAppCheckoutState {
  url: string | null;
  message: string;
  truncated: boolean;
  mode: WhatsAppMessageMode | null;
  disabled: boolean;
  /** Motivo legible cuando `disabled` es `true`; `null` cuando esta listo. */
  reason: string | null;
}

export interface UseWhatsAppCheckoutOptions {
  /** Saludo de `GET /config`; si no viene se usa el de `@ritualee/shared`. */
  greeting?: MaybeRefOrGetter<string | undefined>;
  /** La revalidacion (D2) marco items que ya no se pueden pedir. */
  hasUnavailable?: MaybeRefOrGetter<boolean>;
  /**
   * Datos todavia en vuelo: la revalidacion del carrito (D2) o `GET /config`.
   *
   * Mientras sea `true` el CTA queda deshabilitado aunque el mensaje ya este
   * construido. El plan lo exige: «Antes de habilitar el CTA, el carrito debe
   * estar revalidado». Sin esto se puede enviar un precio caducado de
   * `localStorage` (R2) o el telefono placeholder del `.env` (R1).
   */
  pending?: MaybeRefOrGetter<boolean>;
  /** Motivo mostrado mientras `pending`. */
  pendingReason?: MaybeRefOrGetter<string | undefined>;
}

const DEFAULT_PENDING_REASON = 'Confirmando precios…';

/**
 * Prepara el enlace de checkout **antes** de que el usuario haga clic.
 *
 * El CTA es un `<a href>` precomputado, nunca un `window.open` tras un
 * `await`: eso pierde el «user gesture» y lo bloquean Safari iOS y Chrome
 * (riesgo R5 del plan).
 */
export function useWhatsAppCheckout(
  items: MaybeRefOrGetter<readonly CartItem[]>,
  phone: MaybeRefOrGetter<string>,
  options: UseWhatsAppCheckoutOptions = {},
) {
  const checkout = computed<WhatsAppCheckoutState>(() => {
    const cartItems = toValue(items);
    const rawPhone = toValue(phone);
    const unavailable = toValue(options.hasUnavailable) ?? false;

    const base: WhatsAppCheckoutState = {
      url: null,
      message: '',
      truncated: false,
      mode: null,
      disabled: true,
      reason: null,
    };

    if (cartItems.length === 0) {
      return { ...base, reason: 'Tu carrito está vacío.' };
    }

    if (rawPhone.trim() === '') {
      return {
        ...base,
        reason: 'Todavía no hay un número de WhatsApp configurado para la tienda.',
      };
    }

    let built;
    try {
      built = buildWhatsAppCheckoutUrl(rawPhone, toWhatsAppLineItems(cartItems), {
        greeting: toValue(options.greeting),
      });
    } catch {
      // Numero invalido: el builder lanza en vez de generar un enlace roto.
      return {
        ...base,
        reason: 'El número de WhatsApp de la tienda no es válido. Escríbenos por otro canal.',
      };
    }

    // El mensaje ya esta construido y se sigue exponiendo (la vista previa y
    // el boton de copiar funcionan); lo unico que se retiene es la `url`, que
    // es lo que decide si el CTA se renderiza como <a> o como <button disabled>.
    const notReady = {
      ...base,
      message: built.message,
      truncated: built.truncated,
      mode: built.mode,
    };

    if (toValue(options.pending) === true) {
      return {
        ...notReady,
        reason: toValue(options.pendingReason) ?? DEFAULT_PENDING_REASON,
      };
    }

    if (unavailable) {
      return { ...notReady, reason: 'Quita los productos agotados para continuar.' };
    }

    return {
      url: built.url,
      message: built.message,
      truncated: built.truncated,
      mode: built.mode,
      disabled: false,
      reason: null,
    };
  });

  return {
    checkout,
    url: computed(() => checkout.value.url),
    message: computed(() => checkout.value.message),
    truncated: computed(() => checkout.value.truncated),
    disabled: computed(() => checkout.value.disabled),
    reason: computed(() => checkout.value.reason),
  };
}
