/**
 * Punto de entrada de `@ritualee/shared`.
 * Unica fuente de tipos entre `apps/api` y `apps/web`: nadie redeclara
 * estos tipos en su propio paquete (riesgo R10 del plan).
 */
export * from './api.js';
export * from './catalog.js';
export * from './admin.js';
export * from './money.js';
export * from './whatsapp.js';
