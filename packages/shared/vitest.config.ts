import { defineConfig } from 'vitest/config';

/**
 * Suite de dominio puro de `@ritualee/shared`.
 *
 * La cobertura va activada por defecto porque el plan (FE-8 y «Estrategia de
 * pruebas») exige un minimo del 95 % en `whatsapp.ts`: es la pieza de mayor
 * riesgo funcional de la entrega y el umbral debe romper el build, no quedar
 * en un script opcional.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.spec.ts'],
    coverage: {
      enabled: true,
      provider: 'v8',
      reporter: ['text-summary'],
      include: ['src/**/*.ts'],
      exclude: ['src/index.ts', 'src/api.ts', 'src/admin.ts', 'src/**/__tests__/**'],
      thresholds: {
        '**/whatsapp.ts': {
          statements: 95,
          branches: 95,
          functions: 95,
          lines: 95,
        },
      },
    },
  },
});
