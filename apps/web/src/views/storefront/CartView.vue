<script setup lang="ts">
import { formatCop } from '@ritualee/shared';
import { storeToRefs } from 'pinia';
import { computed, onMounted, ref } from 'vue';

import BaseButton from '@/components/common/BaseButton.vue';
import AppContainer from '@/components/layout/AppContainer.vue';
import CartLineItem from '@/components/storefront/CartLineItem.vue';
import CartSummary from '@/components/storefront/CartSummary.vue';
import CopyMessageFallback from '@/components/storefront/CopyMessageFallback.vue';
import WhatsAppCheckoutButton from '@/components/storefront/WhatsAppCheckoutButton.vue';
import { useWhatsAppCheckout } from '@/composables/useWhatsAppCheckout';
import { validateCart } from '@/services/cart.service';
import { useCartStore } from '@/stores/cart';
import { useConfigStore } from '@/stores/config';

const cart = useCartStore();
const config = useConfigStore();

const { items, itemCount, totalCop, hasUnavailable, priceChanges, isEmpty } = storeToRefs(cart);

/**
 * La revalidacion (D2) es informativa: si falla, el carrito sigue vivo.
 *
 * Arranca en `true` cuando hay algo que revalidar para que el CTA nunca este
 * habilitado en el primer frame, antes de que `onMounted` dispare la llamada.
 */
const validating = ref(cart.items.length > 0);
const validationFailed = ref(false);

/**
 * `GET /config` todavia no ha resuelto. Sin esto, `config.whatsappPhone` cae
 * al fallback `VITE_WHATSAPP_PHONE`, que por defecto es el numero de EJEMPLO:
 * el pedido se iria a un numero inexistente (R1). En cuanto la peticion
 * termina —con exito o con `failed`— se libera y el fallback pasa a ser una
 * decision consciente, como prevé Q1.
 */
const awaitingConfig = computed(() => config.config === null && !config.failed);

/** Ventana en la que el mensaje existe pero todavia no es de fiar. */
const checkoutPending = computed(() => validating.value || awaitingConfig.value);

const { checkout } = useWhatsAppCheckout(items, () => config.whatsappPhone, {
  greeting: () => config.config?.whatsappGreeting,
  hasUnavailable,
  pending: checkoutPending,
  pendingReason: () =>
    validating.value ? 'Confirmando precios…' : 'Cargando los datos de la tienda…',
});

async function revalidate(): Promise<void> {
  if (cart.items.length === 0) return;

  validating.value = true;
  validationFailed.value = false;
  try {
    cart.applyValidation(await validateCart(cart.toValidateRequest()));
  } catch {
    validationFailed.value = true;
  } finally {
    validating.value = false;
  }
}

onMounted(() => {
  void config.load();
  void revalidate();
});
</script>

<template>
  <AppContainer class="cart">
    <h1 class="cart__title">Tu carrito</h1>

    <div v-if="isEmpty" class="cart__empty">
      <p class="cart__empty-title rt-display">Todavía no has elegido nada</p>
      <p class="cart__empty-text">
        Cuando encuentres tu ritual favorito, aparecerá aquí y podremos cerrarlo por WhatsApp.
      </p>
      <BaseButton to="/catalogo" size="lg">Ver el catálogo</BaseButton>
    </div>

    <div v-else class="cart__layout">
      <section class="cart__items" aria-label="Productos en el carrito">
        <p v-if="validating" class="cart__notice" role="status">Confirmando precios…</p>

        <p v-if="validationFailed" class="cart__notice cart__notice--warn" role="status">
          No pudimos confirmar precios; verifícalos con nosotros por WhatsApp.
        </p>

        <div v-if="priceChanges.length > 0" class="cart__notice cart__notice--info" role="status">
          <p><strong>Algunos precios cambiaron</strong> desde que armaste el carrito:</p>
          <ul class="cart__changes">
            <li v-for="change in priceChanges" :key="change.variantId">
              {{ change.productName }}: {{ formatCop(change.previousPriceCop) }} →
              {{ formatCop(change.currentPriceCop) }}
            </li>
          </ul>
        </div>

        <div v-if="hasUnavailable" class="cart__notice cart__notice--error" role="alert">
          <p>Hay productos que ya no están disponibles.</p>
          <button type="button" class="cart__link-button" @click="cart.removeUnavailable()">
            Quitarlos todos
          </button>
        </div>

        <CartLineItem
          v-for="item in items"
          :key="item.variantId"
          :item="item"
          :unavailable="cart.isUnavailable(item.variantId)"
          @update:qty="cart.setQty(item.variantId, $event)"
          @remove="cart.remove(item.variantId)"
        />
      </section>

      <div class="cart__aside">
        <CartSummary :total-cop="totalCop" :item-count="itemCount">
          <WhatsAppCheckoutButton
            :url="checkout.url"
            :disabled="checkout.disabled"
            :reason="checkout.reason"
          />

          <p v-if="checkout.truncated" class="cart__truncated">
            Tu pedido es largo: el mensaje va resumido y el detalle completo te lo pasamos por el
            chat.
          </p>

          <CopyMessageFallback
            v-if="checkout.message !== ''"
            :message="checkout.message"
            :phone="config.whatsappPhone"
          />
        </CartSummary>
      </div>
    </div>
  </AppContainer>
</template>

<style scoped>
.cart {
  padding-block: var(--rt-space-8) var(--rt-space-10);
}

.cart__title {
  margin-bottom: var(--rt-space-6);
}

.cart__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--rt-space-4);
  padding-block: var(--rt-space-9);
  text-align: center;
}

.cart__empty-title {
  font-size: var(--rt-text-2xl);
}

.cart__empty-text {
  max-width: 46ch;
  color: var(--rt-color-text-muted);
}

.cart__layout {
  display: grid;
  gap: var(--rt-space-8);
  align-items: start;
}

.cart__notice {
  padding: var(--rt-space-3) var(--rt-space-4);
  margin-bottom: var(--rt-space-4);
  border-radius: var(--rt-radius-md);
  background: var(--rt-surface-muted);
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text);
}

.cart__notice--info {
  background: var(--rt-surface-soft);
  color: var(--rt-wine-600);
}

.cart__notice--warn {
  border: 1px solid var(--rt-border);
}

.cart__notice--error {
  border: 1px solid var(--rt-color-danger);
  color: var(--rt-color-danger);
}

.cart__changes {
  margin-top: var(--rt-space-2);
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-1);
}

.cart__link-button {
  margin-top: var(--rt-space-2);
  border: 0;
  background: transparent;
  color: var(--rt-color-danger);
  text-decoration: underline;
  padding: 0;
}

.cart__truncated {
  font-size: var(--rt-text-sm);
  color: var(--rt-color-text-muted);
}

@media (min-width: 900px) {
  .cart__layout {
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: var(--rt-space-9);
  }

  .cart__aside {
    position: sticky;
    top: calc(var(--rt-header-height) + var(--rt-space-4));
  }
}
</style>
