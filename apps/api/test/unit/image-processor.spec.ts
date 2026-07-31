import { describe, expect, it } from 'vitest';

import { ALLOWED_MIME_TYPES, detectImageMime } from '../../src/lib/image-processor.js';

function withPrefix(bytes: number[], length = 32): Buffer {
  const buffer = Buffer.alloc(length);
  Buffer.from(bytes).copy(buffer);
  return buffer;
}

describe('detectImageMime', () => {
  it('reconoce JPEG por su firma', () => {
    expect(detectImageMime(withPrefix([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
  });

  it('reconoce PNG por su firma', () => {
    expect(detectImageMime(withPrefix([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(
      'image/png',
    );
  });

  it('reconoce WebP (RIFF....WEBP)', () => {
    const buffer = Buffer.alloc(32);
    buffer.write('RIFF', 0, 'ascii');
    buffer.write('WEBP', 8, 'ascii');
    expect(detectImageMime(buffer)).toBe('image/webp');
  });

  it('rechaza un texto plano aunque se llame .png', () => {
    expect(detectImageMime(Buffer.from('esto no es una imagen, es texto'))).toBeNull();
  });

  it('rechaza buffers demasiado cortos', () => {
    expect(detectImageMime(Buffer.from([0xff, 0xd8]))).toBeNull();
  });

  it('solo admite los tres formatos del contrato', () => {
    expect([...ALLOWED_MIME_TYPES]).toEqual(['image/jpeg', 'image/png', 'image/webp']);
  });
});
