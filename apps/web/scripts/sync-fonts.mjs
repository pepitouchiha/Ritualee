/**
 * Copia las tipografias self-hosted desde `node_modules/@fontsource/*` a
 * `public/fonts/`.
 *
 * FE-2 exige tipografias servidas desde el propio origen, con CERO llamadas a
 * Google Fonts u otro CDN. Los paquetes `@fontsource` traen los `.woff2` con
 * licencia SIL OFL; este script solo los mueve al directorio publico para que
 * `typography.css` los referencie como `/fonts/<archivo>.woff2`.
 *
 * Se ejecuta en `predev`, `prebuild` y `pretest`, asi que los archivos siempre
 * estan presentes sin necesidad de versionar binarios.
 */
import { copyFile, mkdir, access } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = resolve(here, '..');
const outDir = resolve(webRoot, 'public/fonts');

/**
 * Cada entrada: [ruta dentro de node_modules, nombre destino].
 * Solo los subsets latin y latin-ext: la marca es «Ritualeé», la `é` es
 * obligatoria.
 */
const FILES = [
  [
    '@fontsource/bodoni-moda/files/bodoni-moda-latin-400-normal.woff2',
    'bodoni-moda-latin-400.woff2',
  ],
  [
    '@fontsource/bodoni-moda/files/bodoni-moda-latin-ext-400-normal.woff2',
    'bodoni-moda-latin-ext-400.woff2',
  ],
  [
    '@fontsource/bodoni-moda/files/bodoni-moda-latin-500-normal.woff2',
    'bodoni-moda-latin-500.woff2',
  ],
  [
    '@fontsource/bodoni-moda/files/bodoni-moda-latin-ext-500-normal.woff2',
    'bodoni-moda-latin-ext-500.woff2',
  ],
  ['@fontsource/questrial/files/questrial-latin-400-normal.woff2', 'questrial-latin-400.woff2'],
  [
    '@fontsource/questrial/files/questrial-latin-ext-400-normal.woff2',
    'questrial-latin-ext-400.woff2',
  ],
];

/** Busca el paquete tanto en el workspace como en el node_modules elevado. */
const ROOTS = [resolve(webRoot, 'node_modules'), resolve(webRoot, '../../node_modules')];

async function firstExisting(relativePath) {
  for (const root of ROOTS) {
    const candidate = resolve(root, relativePath);
    try {
      await access(candidate);
      return candidate;
    } catch {
      // siguiente raiz
    }
  }
  return null;
}

async function main() {
  await mkdir(outDir, { recursive: true });

  const missing = [];
  for (const [source, target] of FILES) {
    const found = await firstExisting(source);
    if (found === null) {
      missing.push(source);
      continue;
    }
    await copyFile(found, resolve(outDir, target));
  }

  if (missing.length > 0) {
    console.warn(
      `[sync-fonts] No se encontraron ${missing.length} archivo(s) de fuente:\n  ` +
        `${missing.join('\n  ')}\n` +
        '  Ejecuta `npm install` en la raiz del monorepo.',
    );
    process.exitCode = 1;
    return;
  }

  // Silencio en caso de exito: este script corre en cada `predev`/`prebuild`.
}

await main();
