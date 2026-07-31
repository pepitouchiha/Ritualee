import type { ApiErrorBody } from '@ritualee/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError, request, setUnauthorizedHandler } from '../http';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('capa http (FE-3)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    setUnauthorizedHandler(null);
    vi.unstubAllGlobals();
  });

  function mockFetch(response: Response | Promise<Response>): ReturnType<typeof vi.fn> {
    const spy = vi.fn().mockResolvedValue(response);
    vi.stubGlobal('fetch', spy);
    return spy;
  }

  it('devuelve el cuerpo parseado en un 200', async () => {
    mockFetch(jsonResponse(200, { storeName: 'Ritualeé' }));

    await expect(request<{ storeName: string }>('/config')).resolves.toEqual({
      storeName: 'Ritualeé',
    });
  });

  it('manda las cookies de sesión en toda petición', async () => {
    const spy = mockFetch(jsonResponse(200, {}));

    await request('/config');

    expect(spy.mock.calls[0]?.[1]).toMatchObject({ credentials: 'include' });
  });

  it('devuelve undefined en un 204 sin intentar parsear', async () => {
    mockFetch(new Response(null, { status: 204 }));

    await expect(request<void>('/admin/auth/logout', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('mapea el envelope de error a ApiClientError', async () => {
    const body: ApiErrorBody = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'El precio no puede ser negativo.',
        details: [{ path: 'priceCop', message: 'Debe ser >= 0' }],
      },
    };
    mockFetch(jsonResponse(400, body));

    const error = await request('/admin/products', { method: 'POST' }).catch((cause) => cause);

    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
      message: 'El precio no puede ser negativo.',
    });
    expect((error as ApiClientError).validationDetails).toEqual([
      { path: 'priceCop', message: 'Debe ser >= 0' },
    ]);
  });

  it('estrecha los detalles de un 409 INCOMPATIBLE_SIZE_GROUP (D9)', async () => {
    const body: ApiErrorBody = {
      error: {
        code: 'INCOMPATIBLE_SIZE_GROUP',
        message: 'Este producto tiene 1 variante con tallas que no aplican.',
        details: [
          {
            variantId: 'var-1',
            sizeCode: '37',
            sizeLabel: 'Talla 37',
            sizeGroup: 'calzado',
            colorName: 'Marfil',
          },
        ],
      },
    };
    mockFetch(jsonResponse(409, body));

    const error = (await request('/admin/products/1', { method: 'PATCH' }).catch(
      (cause) => cause,
    )) as ApiClientError;

    expect(error.incompatibleVariants).toHaveLength(1);
    expect(error.incompatibleVariants[0]?.sizeCode).toBe('37');
    // El getter no mezcla tipos de detalle.
    expect(error.validationDetails).toEqual([]);
  });

  it('convierte una respuesta que no es el envelope en INTERNAL_ERROR', async () => {
    mockFetch(new Response('<html>502</html>', { status: 502 }));

    const error = (await request('/products').catch((cause) => cause)) as ApiClientError;

    expect(error.code).toBe('INTERNAL_ERROR');
    expect(error.status).toBe(502);
    expect(error.message).not.toContain('html');
  });

  it('traduce un fallo de red en un mensaje legible', async () => {
    const spy = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', spy);

    const error = (await request('/products').catch((cause) => cause)) as ApiClientError;

    expect(error).toBeInstanceOf(ApiClientError);
    expect(error.status).toBe(0);
    expect(error.message).toContain('No pudimos conectar');
  });

  it('dispara el hook global solo ante un 401 bajo /admin', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);

    const body: ApiErrorBody = { error: { code: 'UNAUTHORIZED', message: 'No autorizado' } };

    mockFetch(jsonResponse(401, body));
    await request('/admin/products').catch(() => undefined);
    expect(handler).toHaveBeenCalledTimes(1);

    mockFetch(jsonResponse(401, body));
    await request('/products').catch(() => undefined);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('serializa la query omitiendo undefined, null y cadenas vacías', async () => {
    const spy = mockFetch(jsonResponse(200, {}));

    await request('/products', {
      query: { category: 'pijamas', q: undefined, sort: null, page: 2, extra: '' },
    });

    const url = String(spy.mock.calls[0]?.[0]);
    expect(url).toContain('category=pijamas');
    expect(url).toContain('page=2');
    expect(url).not.toContain('q=');
    expect(url).not.toContain('sort=');
    expect(url).not.toContain('extra=');
  });

  it('no fija Content-Type en multipart: lo pone el navegador con su boundary', async () => {
    const spy = mockFetch(jsonResponse(201, []));
    const formData = new FormData();
    formData.append('files', new Blob(['x']), 'a.png');

    await request('/admin/products/1/images', { method: 'POST', formData });

    const init = spy.mock.calls[0]?.[1] as RequestInit;
    expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined();
    expect(init.body).toBe(formData);
  });
});
