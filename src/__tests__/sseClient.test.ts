import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSseClient, type SseConnectionState } from '../api/sse';

class MockEventSource {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  static instances: MockEventSource[] = [];

  readonly url: string;
  readonly withCredentials: boolean;
  readyState = MockEventSource.CONNECTING;
  onopen: ((ev: Event) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  private listeners = new Map<string, Set<(ev: MessageEvent<string>) => void>>();

  constructor(url: string, init?: EventSourceInit) {
    this.url = url;
    this.withCredentials = Boolean(init?.withCredentials);
    MockEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: EventListener): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(listener as (ev: MessageEvent<string>) => void);
  }

  close(): void {
    this.readyState = MockEventSource.CLOSED;
  }

  triggerOpen(): void {
    this.readyState = MockEventSource.OPEN;
    this.onopen?.(new Event('open'));
  }

  triggerError(): void {
    this.readyState = MockEventSource.CONNECTING;
    this.onerror?.(new Event('error'));
  }

  emitEvent(type: string, data: unknown, lastEventId = ''): void {
    const handlers = this.listeners.get(type);
    if (!handlers) return;
    const ev = {
      type,
      data: JSON.stringify(data),
      lastEventId,
    } as MessageEvent<string>;
    for (const fn of handlers) {
      fn(ev);
    }
  }
}

describe('BvrSseClient (src/api/sse.ts)', () => {
  beforeEach(() => {
    MockEventSource.instances = [];
    vi.useFakeTimers();
    vi.stubGlobal('EventSource', MockEventSource);
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('connects with credentials to /api/sse/stream?channel=counter and dispatches typed ORDER_EVENT, PAYMENT_ALERT, and STAFF_ALERT payloads', () => {
    const client = createSseClient('counter');
    expect(MockEventSource.instances).toHaveLength(1);
    const es = MockEventSource.instances[0]!;
    expect(es.url).toBe('/api/sse/stream?channel=counter');
    expect(es.withCredentials).toBe(true);

    const onOrder = vi.fn();
    const onPayment = vi.fn();
    const onStaff = vi.fn();

    client.subscribe('ORDER_EVENT', onOrder);
    client.subscribe('PAYMENT_ALERT', onPayment);
    client.subscribe('STAFF_ALERT', onStaff);

    es.triggerOpen();

    es.emitEvent(
      'ORDER_EVENT',
      {
        event_seq: 'seq-42',
        order_id: 'ord-1',
        display_code: 'NLG-261212-001',
        area_tag: 'Ramagiri',
        aggregate: 'ORDER',
        from_status: 'ORDER_PLACED',
        to_status: 'KOT_SENT',
        version: 2,
        updated_at: '2026-12-12T12:00:00Z',
      },
      '42',
    );

    es.emitEvent('PAYMENT_ALERT', {
      reason: 'AMOUNT_MISMATCH',
      gateway_order_id: 'cf-ord-99',
      expected_paise: 54000,
      received_paise: 44000,
      detected_at: '2026-12-12T12:01:00Z',
    });

    es.emitEvent('STAFF_ALERT', {
      kind: 'ORDER_WAITING',
      order_id: 'ord-2',
      display_code: 'NLG-261212-002',
      refund_id: null,
      since: '2026-12-12T11:55:00Z',
    });

    expect(onOrder).toHaveBeenCalledWith(
      expect.objectContaining({ display_code: 'NLG-261212-001', to_status: 'KOT_SENT' }),
      expect.objectContaining({ eventId: '42' }),
    );
    expect(onPayment).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'AMOUNT_MISMATCH', gateway_order_id: 'cf-ord-99' }),
      expect.any(Object),
    );
    expect(onStaff).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'ORDER_WAITING', display_code: 'NLG-261212-002' }),
      expect.any(Object),
    );
    expect(client.getSnapshot().lastEventSeq).toBe('seq-42');

    client.close();
    expect(es.readyState).toBe(MockEventSource.CLOSED);
  });

  it('stays connected during quiet periods and transitions connected -> reconnecting -> stale (>10s) -> offline (>25s) on error', () => {
    const client = createSseClient('counter');
    const es = MockEventSource.instances[0]!;
    const states: SseConnectionState[] = [];
    client.onStateChange((snap) => states.push(snap.state));

    es.triggerOpen();
    expect(client.getSnapshot().state).toBe('connected');

    // Quiet connected period (60s with no events) must NOT falsely degrade to stale/offline
    vi.advanceTimersByTime(60_000);
    expect(client.getSnapshot().state).toBe('connected');

    // Stream disconnects
    es.triggerError();
    expect(client.getSnapshot().state).toBe('reconnecting');

    vi.advanceTimersByTime(11_000);
    expect(client.getSnapshot().state).toBe('stale');

    vi.advanceTimersByTime(15_000);
    expect(client.getSnapshot().state).toBe('offline');

    // Recovers cleanly when EventSource reconnects
    es.triggerOpen();
    expect(client.getSnapshot().state).toBe('connected');
    expect(states).toEqual(['reconnecting', 'connected', 'reconnecting', 'stale', 'offline', 'connected']);

    client.close();
  });
});
