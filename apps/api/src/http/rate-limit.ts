import type { RequestHandler } from 'express';

import { rateLimited } from '../lib/errors.js';

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
}

export interface RateLimiter {
  middleware: RequestHandler;
  /** Vacia el registro (util entre tests). */
  reset(): void;
}

/**
 * Limitador por IP en memoria, con ventana deslizante.
 * Suficiente para una sola instancia; si algun dia hay varias, esto se
 * sustituye por un contador en Redis sin tocar los controladores.
 */
export function createRateLimit(options: RateLimitOptions): RateLimiter {
  const hits = new Map<string, number[]>();

  const middleware: RequestHandler = (req, _res, next) => {
    const key = req.ip ?? req.socket.remoteAddress ?? 'desconocida';
    const now = Date.now();
    const windowStart = now - options.windowMs;

    const previous = hits.get(key) ?? [];
    const recent = previous.filter((timestamp) => timestamp > windowStart);

    if (recent.length >= options.max) {
      hits.set(key, recent);
      next(rateLimited(options.message));
      return;
    }

    recent.push(now);
    hits.set(key, recent);

    // Poda barata para que el mapa no crezca sin limite.
    if (hits.size > 5_000) {
      for (const [mapKey, timestamps] of hits) {
        if (timestamps.every((timestamp) => timestamp <= windowStart)) hits.delete(mapKey);
      }
    }

    next();
  };

  return {
    middleware,
    reset: () => hits.clear(),
  };
}
