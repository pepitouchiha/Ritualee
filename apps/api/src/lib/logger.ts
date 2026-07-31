import { env } from '../config/env.js';

type Level = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const MIN_LEVEL: number = env.isTest ? LEVEL_ORDER.error : LEVEL_ORDER.debug;

function serializeError(value: unknown): unknown {
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack,
      ...(value.cause === undefined ? {} : { cause: serializeError(value.cause) }),
    };
  }
  return value;
}

function emit(level: Level, message: string, context?: Record<string, unknown>): void {
  if (LEVEL_ORDER[level] < MIN_LEVEL) return;

  const payload: Record<string, unknown> = {
    level,
    time: new Date().toISOString(),
    message,
  };
  if (context) {
    for (const [key, value] of Object.entries(context)) {
      payload[key] = key === 'error' || key === 'err' ? serializeError(value) : value;
    }
  }

  const line = env.isProduction ? JSON.stringify(payload) : formatPretty(level, message, context);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

function formatPretty(level: Level, message: string, context?: Record<string, unknown>): string {
  const head = `[${new Date().toISOString()}] ${level.toUpperCase().padEnd(5)} ${message}`;
  if (!context || Object.keys(context).length === 0) return head;
  const rest = Object.entries(context)
    .map(([key, value]) => {
      if (key === 'error' || key === 'err') {
        const serialized = serializeError(value);
        if (serialized && typeof serialized === 'object' && 'stack' in serialized) {
          return `\n${String((serialized as { stack?: string }).stack)}`;
        }
      }
      return ` ${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`;
    })
    .join('');
  return head + rest;
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) => emit('debug', message, context),
  info: (message: string, context?: Record<string, unknown>) => emit('info', message, context),
  warn: (message: string, context?: Record<string, unknown>) => emit('warn', message, context),
  error: (message: string, context?: Record<string, unknown>) => emit('error', message, context),
};
