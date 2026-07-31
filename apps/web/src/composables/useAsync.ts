import { onScopeDispose, ref, shallowRef } from 'vue';

import { ApiClientError } from '@/services/http';

export interface UseAsyncOptions {
  /** Lanza la primera carga al crear el composable. Default `true`. */
  immediate?: boolean;
}

/**
 * Estado completo de una carga remota: `loading`, `error` y `data`.
 *
 * Toda vista que carga datos debe manejar los tres estados mas el vacio; este
 * composable existe para que ninguna se deje uno sin cubrir.
 */
export function useAsync<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  options: UseAsyncOptions = {},
) {
  const data = shallowRef<T | null>(null);
  const error = shallowRef<ApiClientError | null>(null);
  const loading = ref(false);
  /** `false` hasta que termina el primer intento: distingue «cargando» de «vacío». */
  const settled = ref(false);

  let controller: AbortController | null = null;

  function normalize(cause: unknown): ApiClientError {
    if (cause instanceof ApiClientError) return cause;
    return new ApiClientError(
      'INTERNAL_ERROR',
      'Ocurrió un error inesperado. Inténtalo de nuevo.',
      0,
    );
  }

  async function run(): Promise<T | null> {
    controller?.abort();
    controller = new AbortController();
    const current = controller;

    loading.value = true;
    error.value = null;

    try {
      const result = await loader(current.signal);
      if (current.signal.aborted) return null;
      data.value = result;
      return result;
    } catch (cause) {
      if (current.signal.aborted) return null;
      error.value = normalize(cause);
      return null;
    } finally {
      if (!current.signal.aborted) {
        loading.value = false;
        settled.value = true;
      }
    }
  }

  onScopeDispose(() => controller?.abort());

  if (options.immediate !== false) {
    void run();
  }

  return { data, error, loading, settled, run, retry: run };
}
