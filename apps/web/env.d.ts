/// <reference types="vite/client" />

/** Variables de entorno de Vite. Nunca se hardcodea una URL de API. */
interface ImportMetaEnv {
  /** Base de la API. Default `/api/v1` (el proxy de Vite lo redirige en dev). */
  readonly VITE_API_BASE_URL?: string;
  /** Fallback del numero de WhatsApp si `GET /config` no responde (Q1). */
  readonly VITE_WHATSAPP_PHONE?: string;
  /** Nombre de la tienda mostrado antes de que `GET /config` responda. */
  readonly VITE_STORE_NAME?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  // Firma estandar de los SFC para TypeScript; no hay props conocidas aqui.
  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>;
  export default component;
}

declare module '*.svg' {
  const src: string;
  export default src;
}
