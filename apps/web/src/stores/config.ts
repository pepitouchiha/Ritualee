import type { StoreConfigDto } from '@ritualee/shared';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { fetchStoreConfig } from '@/services/config.service';

/** Fallbacks si `GET /config` aun no respondio o la API esta caida (Q1). */
const FALLBACK_PHONE = import.meta.env.VITE_WHATSAPP_PHONE ?? '';
const FALLBACK_STORE_NAME = import.meta.env.VITE_STORE_NAME ?? 'Ritualeé';
const FALLBACK_GREETING = 'Hola, quiero comprar los siguientes productos:';

/** Configuracion de tienda cacheada por sesion (FE-3). */
export const useConfigStore = defineStore('config', () => {
  const config = ref<StoreConfigDto | null>(null);
  const loading = ref(false);
  const failed = ref(false);
  let inFlight: Promise<void> | null = null;

  const storeName = computed(() => config.value?.storeName ?? FALLBACK_STORE_NAME);
  const whatsappPhone = computed(() => config.value?.whatsappPhone ?? FALLBACK_PHONE);
  const whatsappGreeting = computed(() => config.value?.whatsappGreeting ?? FALLBACK_GREETING);

  /** Idempotente: varias vistas pueden pedirla sin duplicar la peticion. */
  function load(): Promise<void> {
    if (config.value !== null) return Promise.resolve();
    if (inFlight !== null) return inFlight;

    loading.value = true;
    inFlight = fetchStoreConfig()
      .then((result) => {
        config.value = result;
        failed.value = false;
      })
      .catch(() => {
        // No bloquea la tienda: se sigue con los fallbacks de entorno.
        failed.value = true;
      })
      .finally(() => {
        loading.value = false;
        inFlight = null;
      });

    return inFlight;
  }

  return { config, loading, failed, storeName, whatsappPhone, whatsappGreeting, load };
});
