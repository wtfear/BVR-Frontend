import 'fake-indexeddb/auto';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiClient } from '../api/client';
import * as sseModule from '../api/sse';
import * as staffSessionModule from '../api/staffSession';
import { I18nProvider } from '../i18n/I18nProvider';
import {
  getDeliveryDb,
  listOfflineHandovers,
  upsertOfflineHandover,
} from '../portals/delivery/db';
import DeliveryPortal from '../portals/delivery';
import { QrCodeSvg } from '../portals/delivery/qrSvg';

const TEST_AID_PIN = 'aaaa1111-1111-4111-8111-111111111111';
const TEST_AID_REVOKED = 'bbbb2222-2222-4222-8222-222222222222';
const STABLE_KEY_PIN = 'cccc3333-3333-4333-8333-333333333333';
const STABLE_KEY_REVOKED = 'dddd4444-4444-4444-8444-444444444444';

function mockRiderSessionAndSse() {
  vi.spyOn(staffSessionModule, 'useStaffSession').mockReturnValue({
    status: 'authenticated',
    user: {
      id: 'rider-1',
      name: 'Suresh Rider',
      role: 'DELIVERY_BOY',
      is_on_duty: true,
      phone_e164: '+919848099999',
      pin_change_required: false,
    },
    error: null,
    refresh: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn().mockResolvedValue(undefined),
  });

  vi.spyOn(sseModule, 'createSseClient').mockReturnValue({
    getSnapshot: () => ({
      state: 'connected',
      lastEventAt: Date.now(),
      lastEventSeq: '1',
      reconnectAttempts: 0,
    }),
    onStateChange: (cb: (snap: sseModule.SseStateSnapshot) => void) => {
      cb({
        state: 'connected',
        lastEventAt: Date.now(),
        lastEventSeq: '1',
        reconnectAttempts: 0,
      });
      return () => {};
    },
    subscribe: () => () => {},
    reconnect: vi.fn(),
    close: vi.fn(),
  } as unknown as sseModule.BvrSseClient);
}

async function clearDexieTables() {
  const db = getDeliveryDb();
  await db.open();
  await Promise.all([
    db.cachedBags.clear(),
    db.cacheMeta.clear(),
    db.offlineHandovers.clear(),
  ]);
}

describe('Delivery Boy QR Encoder & Dexie Offline Queue', () => {
  beforeEach(async () => {
    await clearDexieTables();
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('encodes /pay/doorstep URL into a square QR SVG matrix without throwing', () => {
    const { container } = render(
      <QrCodeSvg
        value={`https://order.nagarajurestaurant.in/pay/doorstep?aid=${TEST_AID_PIN}`}
        sizePx={220}
      />,
    );

    const svg = screen.getByRole('img', { name: 'Doorstep UPI QR Code' });
    const viewBox = svg.getAttribute('viewBox') ?? '';
    const [, , w, h] = viewBox.split(' ').map(Number);
    expect(w).toBeGreaterThanOrEqual(29);
    expect(w).toBe(h);

    const pathEl = container.querySelector('path');
    expect(pathEl?.getAttribute('d')).toMatch(/^M\d+ \d+h1v1h-1z/);
  });

  it('persists stable idempotencyKey in Dexie, flushes #47 on online, handles 422 INVALID_OTP_CASH_RECORDED -> NEEDS_PIN_FIX, and handles 409 ASSIGNMENT_REVOKED -> #49', async () => {
    mockRiderSessionAndSse();

    await upsertOfflineHandover({
      assignment_id: TEST_AID_PIN,
      display_code: 'NLG-261212-301',
      area_tag: 'Ramagiri',
      collect_paise: 54000,
      expected_assignment_version: 2,
      cash_collected: true,
      otp: '9999',
      offline_recorded_at: '2026-12-12T12:15:00.000Z',
      idempotencyKey: STABLE_KEY_PIN,
      status: 'PENDING',
      queued_at: '2026-12-12T12:15:00.000Z',
    });

    await upsertOfflineHandover({
      assignment_id: TEST_AID_REVOKED,
      display_code: 'NLG-261212-302',
      area_tag: 'Clock Tower',
      collect_paise: 64000,
      expected_assignment_version: 3,
      cash_collected: true,
      otp: '1234',
      offline_recorded_at: '2026-12-12T12:16:00.000Z',
      idempotencyKey: STABLE_KEY_REVOKED,
      status: 'PENDING',
      queued_at: '2026-12-12T12:16:00.000Z',
    });

    vi.spyOn(apiClient, 'get').mockResolvedValue({
      assignments: [],
      cash_in_hand_paise: 54000,
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((path) => {
      if (path === `/assignments/${TEST_AID_PIN}/complete-offline-handover`) {
        return Promise.reject(
          new ApiClientError(422, 'INVALID_OTP_CASH_RECORDED', 'PIN wrong, cash already saved'),
        );
      }
      if (path === `/assignments/${TEST_AID_REVOKED}/complete-offline-handover`) {
        return Promise.reject(
          new ApiClientError(409, 'ASSIGNMENT_REVOKED', 'Reassigned to another rider'),
        );
      }
      if (path === `/assignments/${TEST_AID_REVOKED}/report-revoked-cash`) {
        return Promise.resolve({ ledger_status: 'DISPUTED' });
      }
      throw new Error(`Unexpected POST ${path}`);
    });

    const user = userEvent.setup();
    render(
      <I18nProvider>
        <DeliveryPortal view="active" />
      </I18nProvider>,
    );

    // Wait for auto-flush on mount while online -> #47 called with exact persisted idempotencyKeys
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        `/assignments/${TEST_AID_PIN}/complete-offline-handover`,
        {
          expected_assignment_version: 2,
          cash_collected: true,
          otp: '9999',
          offline_recorded_at: '2026-12-12T12:15:00.000Z',
        },
        expect.objectContaining({
          idempotent: true,
          idempotencyKey: STABLE_KEY_PIN,
          staffAuth: true,
        }),
      );
      expect(postSpy).toHaveBeenCalledWith(
        `/assignments/${TEST_AID_REVOKED}/complete-offline-handover`,
        {
          expected_assignment_version: 3,
          cash_collected: true,
          otp: '1234',
          offline_recorded_at: '2026-12-12T12:16:00.000Z',
        },
        expect.objectContaining({
          idempotent: true,
          idempotencyKey: STABLE_KEY_REVOKED,
          staffAuth: true,
        }),
      );
    });

    // Verify 422 INVALID_OTP_CASH_RECORDED transitioned Dexie entry to NEEDS_PIN_FIX without asking to re-collect cash
    await screen.findByText(/Cash recorded on server! Re-enter corrected 4-digit customer PIN:/i);
    const rowsAfterFlush = await listOfflineHandovers();
    const pinFixRec = rowsAfterFlush.find((r) => r.assignment_id === TEST_AID_PIN);
    const revokedRec = rowsAfterFlush.find((r) => r.assignment_id === TEST_AID_REVOKED);
    expect(pinFixRec?.status).toBe('NEEDS_PIN_FIX');
    expect(pinFixRec?.cashRecordedOnServer).toBe(true);
    expect(revokedRec?.status).toBe('REVOKED');

    // Verify 409 ASSIGNMENT_REVOKED card lets rider submit #49 report-revoked-cash
    expect(screen.getByText(/409 ASSIGNMENT_REVOKED — ORDER REASSIGNED/i)).toBeInTheDocument();
    const noteInput = screen.getByLabelText('Revoked cash report note');
    await user.type(noteInput, 'Collected ₹640 cash at gate');
    await user.click(
      screen.getByRole('button', { name: /I Already Collected Cash — Report to Counter/i }),
    );

    await waitFor(() =>
      expect(postSpy).toHaveBeenCalledWith(
        `/assignments/${TEST_AID_REVOKED}/report-revoked-cash`,
        { note: 'Collected ₹640 cash at gate' },
        expect.objectContaining({ idempotent: true, staffAuth: true }),
      ),
    );
  });
});
