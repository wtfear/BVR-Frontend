import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiClient, setUnauthorizedHandler } from '../api/client';

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

describe('apiClient (src/api/client.ts)', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    setUnauthorizedHandler(null);
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    setUnauthorizedHandler(null);
    vi.unstubAllGlobals();
  });

  it('uses single-flight POST /api/auth/staff/refresh across concurrent 401 staff requests and notifies unauthorizedHandler on failure', async () => {
    let resolveRefresh!: (res: Response) => void;
    const refreshPromise = new Promise<Response>((resolve) => {
      resolveRefresh = resolve;
    });

    let ordersAttempt = 0;
    let devicesAttempt = 0;

    fetchMock.mockImplementation((input) => {
      const url = String(input);
      if (url === '/api/auth/staff/refresh') {
        return refreshPromise;
      }
      if (url === '/api/orders') {
        ordersAttempt += 1;
        return Promise.resolve(
          ordersAttempt === 1
            ? jsonResponse({ error: { code: 'UNAUTHENTICATED', message: 'Expired', retryable: false, request_id: 'r1' } }, 401)
            : jsonResponse({ data: [{ id: 'o-1' }] }, 200),
        );
      }
      if (url === '/api/admin/devices') {
        devicesAttempt += 1;
        return Promise.resolve(
          devicesAttempt === 1
            ? jsonResponse({ error: { code: 'UNAUTHENTICATED', message: 'Expired', retryable: false, request_id: 'r2' } }, 401)
            : jsonResponse({ devices: [{ id: 'd-1' }] }, 200),
        );
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    const p1 = apiClient.get<{ data: unknown[] }>('/orders', { staffAuth: true });
    const p2 = apiClient.get<{ devices: unknown[] }>('/admin/devices', { staffAuth: true });

    // Wait for both requests to hit 401 and coalesce onto the single refresh call
    await vi.waitFor(() => {
      const refreshCalls = fetchMock.mock.calls.filter(([u]) => u === '/api/auth/staff/refresh');
      expect(refreshCalls).toHaveLength(1);
    });

    resolveRefresh(jsonResponse({ ok: true }, 200));

    const [res1, res2] = await Promise.all([p1, p2]);
    expect(res1.data).toHaveLength(1);
    expect(res2.devices).toHaveLength(1);
    expect(fetchMock.mock.calls.filter(([u]) => u === '/api/auth/staff/refresh')).toHaveLength(1);

    // Second phase: when refresh itself fails, unauthorizedHandler must run and ApiClientError is thrown
    const onUnauth = vi.fn();
    setUnauthorizedHandler(onUnauth);
    fetchMock.mockImplementation((input) => {
      const url = String(input);
      if (url === '/api/auth/staff/refresh') {
        return Promise.resolve(
          jsonResponse({ error: { code: 'SESSION_REVOKED', message: 'Revoked', retryable: false, request_id: 'r3' } }, 401),
        );
      }
      return Promise.resolve(
        jsonResponse({ error: { code: 'UNAUTHENTICATED', message: 'Denied', retryable: false, request_id: 'r4' } }, 401),
      );
    });

    await expect(apiClient.get('/admin/health', { staffAuth: true })).rejects.toBeInstanceOf(
      ApiClientError,
    );
    expect(onUnauth).toHaveBeenCalledTimes(1);
  });

  it('never triggers /api/auth/staff/refresh or unauthorizedHandler when staffAuth is false on customer routes', async () => {
    const onUnauth = vi.fn();
    setUnauthorizedHandler(onUnauth);

    fetchMock.mockResolvedValue(
      jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'Customer login required', retryable: false, request_id: 'c1' } },
        401,
      ),
    );

    await expect(apiClient.get('/customer/me', { staffAuth: false })).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHENTICATED',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/customer/me');
    expect(onUnauth).not.toHaveBeenCalled();
  });

  it('attaches UUIDv4 Idempotency-Key when idempotent is true and reuses explicit idempotencyKey on retries', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ ok: true }, 200)));

    await apiClient.post('/checkout/sessions/sid-1/cod', { menu_version: 2 }, { idempotent: true, staffAuth: false });
    const firstHeaders = fetchMock.mock.calls[0]?.[1]?.headers as Headers;
    const autoKey = firstHeaders.get('Idempotency-Key');
    expect(autoKey).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

    const stableAttemptKey = '7f3a1c2d-9b40-41e5-a123-456789abcdef';
    await apiClient.post(
      '/checkout/sessions/sid-1/prepaid',
      { menu_version: 2 },
      { idempotent: true, idempotencyKey: stableAttemptKey, staffAuth: false },
    );
    await apiClient.post(
      '/checkout/sessions/sid-1/prepaid',
      { menu_version: 2 },
      { idempotent: true, idempotencyKey: stableAttemptKey, staffAuth: false },
    );

    const retryHeaders1 = fetchMock.mock.calls[1]?.[1]?.headers as Headers;
    const retryHeaders2 = fetchMock.mock.calls[2]?.[1]?.headers as Headers;
    expect(retryHeaders1.get('Idempotency-Key')).toBe(stableAttemptKey);
    expect(retryHeaders2.get('Idempotency-Key')).toBe(stableAttemptKey);
  });

  it('omits Content-Type for FormData uploads while sending JSON Content-Type and credentials: include for JSON mutations', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ image_url: '/img.webp' }, 200)));

    const fd = new FormData();
    fd.append('file', new Blob(['RIFF....WEBP'], { type: 'image/webp' }), 'dish.webp');

    await apiClient.upload('/admin/menu/item-1/image', fd, { staffAuth: true });
    const uploadInit = fetchMock.mock.calls[0]?.[1];
    const uploadHeaders = uploadInit?.headers as Headers;
    expect(uploadInit?.credentials).toBe('include');
    expect(uploadInit?.body).toBe(fd);
    expect(uploadHeaders.has('Content-Type')).toBe(false);

    await apiClient.post('/admin/zones', { name: 'Core' }, { staffAuth: true });
    const jsonInit = fetchMock.mock.calls[1]?.[1];
    const jsonHeaders = jsonInit?.headers as Headers;
    expect(jsonInit?.credentials).toBe('include');
    expect(jsonHeaders.get('Content-Type')).toBe('application/json');
    expect(jsonInit?.body).toBe(JSON.stringify({ name: 'Core' }));
  });
});
