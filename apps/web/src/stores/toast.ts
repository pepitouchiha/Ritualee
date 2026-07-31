import { defineStore } from 'pinia';
import { ref } from 'vue';

export type ToastTone = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
  /** Ruta opcional a la que enlaza el toast (ej. «Ver carrito»). */
  actionLabel?: string;
  actionTo?: string;
}

const DEFAULT_DURATION_MS = 5_000;

let nextId = 1;

/** Avisos efimeros. Se anuncian con `aria-live` en `ToastHost`. */
export const useToastStore = defineStore('toast', () => {
  const toasts = ref<Toast[]>([]);
  const timers = new Map<number, ReturnType<typeof setTimeout>>();

  function dismiss(id: number): void {
    toasts.value = toasts.value.filter((toast) => toast.id !== id);
    const timer = timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      timers.delete(id);
    }
  }

  function push(toast: Omit<Toast, 'id'>, duration = DEFAULT_DURATION_MS): number {
    const id = nextId++;
    toasts.value = [...toasts.value, { ...toast, id }];
    timers.set(
      id,
      setTimeout(() => dismiss(id), duration),
    );
    return id;
  }

  const success = (message: string, extra?: Partial<Omit<Toast, 'id' | 'message' | 'tone'>>) =>
    push({ message, tone: 'success', ...extra });
  const error = (message: string) => push({ message, tone: 'error' });
  const info = (message: string) => push({ message, tone: 'info' });

  return { toasts, push, dismiss, success, error, info };
});
