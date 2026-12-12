import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import * as sseModule from '../api/sse';
import * as staffSessionModule from '../api/staffSession';
import type { KitchenOrder, OrderDetail } from '../api/types';
import { I18nProvider } from '../i18n/I18nProvider';
import { CancelOrRejectModal } from '../portals/counter/CounterModals';
import KitchenKdsPortal from '../portals/kds';

function makeOrderDetail(): OrderDetail {
  return {
    id: 'ord-counter-1',
    display_code: 'NLG-261212-101',
    area_tag: 'Clock Tower',
    status: 'KOT_SENT',
    version: 3,
    kitchen_mode_snapshot: 'PRINTER_KOT',
    kot_emergency_flagged: false,
    created_at: '2026-12-12T12:00:00Z',
    updated_at: '2026-12-12T12:00:00Z',
    kot_printed_at: '2026-12-12T12:00:10Z',
    kds_cancel_acked_at: null,
    special_instructions: null,
    items: [
      {
        name: 'Chicken Dum Biryani',
        name_te: 'చికెన్ దమ్ బిర్యానీ',
        variant_label: 'Full',
        variant_label_te: 'ఫుల్',
        diet_type: 'NON_VEG',
        qty: 1,
        unit_price_paise: 29000,
        line_total_paise: 29000,
      },
    ],
    exception_reasons: [],
    payment_mode: 'PREPAID',
    delivered_at: null,
    failure_fault_class: null,
    refund_eligibility: null,
    customer: {
      name: 'Ramesh',
      phone_e164: '+919848012345',
      address: { house_no: '4-2-118', landmark: 'Near Clock Tower' },
    },
    pricing: {
      subtotal_paise: 29000,
      packaging_fee_paise: 0,
      delivery_fee_paise: 2500,
      taxable_value_paise: 30000,
      cgst_paise: 750,
      sgst_paise: 750,
      round_off_paise: 0,
      total_paise: 31500,
      gst_mode: 'INCLUSIVE',
    },
    assignment: null,
    cod: null,
    refund: null,
    print_jobs: [],
  };
}

function makeKitchenOrder(overrides: Partial<KitchenOrder> = {}): KitchenOrder {
  return {
    id: 'kds-ord-1',
    display_code: 'NLG-261212-201',
    area_tag: 'Ramagiri',
    status: 'KOT_PREPARING',
    version: 4,
    kitchen_mode_snapshot: 'KDS',
    kot_emergency_flagged: false,
    created_at: '2026-12-12T12:00:00Z',
    updated_at: '2026-12-12T12:02:00Z',
    kot_printed_at: null,
    kds_cancel_acked_at: null,
    special_instructions: null,
    note_withheld: true,
    items: [
      {
        name: 'Mutton Dum Biryani',
        name_te: 'మటన్ దమ్ బిర్యానీ',
        variant_label: 'Family Pack',
        variant_label_te: 'ఫ్యామిలీ ప్యాక్',
        diet_type: 'NON_VEG',
        qty: 2,
      },
    ],
    ...overrides,
  };
}

function mockKdsStaffAndSse() {
  vi.spyOn(staffSessionModule, 'useStaffSession').mockReturnValue({
    status: 'authenticated',
    user: {
      id: 'kds-1',
      name: 'KDS Tablet',
      role: 'KOT',
      is_on_duty: true,
      phone_e164: '+910000000000',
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

describe('Counter & Kitchen KDS Behavioral Guardrails', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('Counter COUNTER_CANCEL_OVERRIDE keeps Confirm disabled until verbal_kitchen_stop_confirmed is checked', async () => {
    const order = makeOrderDetail();
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ ok: true });
    const onDone = vi.fn();
    const onClose = vi.fn();

    const user = userEvent.setup();
    render(
      <CancelOrRejectModal
        order={order}
        event="COUNTER_CANCEL_OVERRIDE"
        onClose={onClose}
        onDone={onDone}
      />,
    );

    const confirmBtn = screen.getByRole('button', {
      name: /Confirm Cancel & Print Stop Slip/i,
    });
    expect(confirmBtn).toBeDisabled();

    const checkbox = screen.getByRole('checkbox', {
      name: /verbal_kitchen_stop_confirmed/i,
    });
    await user.click(checkbox);
    expect(confirmBtn).toBeEnabled();

    await user.click(confirmBtn);
    await waitFor(() =>
      expect(postSpy).toHaveBeenCalledWith(
        `/orders/${order.id}/transition`,
        expect.objectContaining({
          event: 'COUNTER_CANCEL_OVERRIDE',
          expected_version: order.version,
          verbal_kitchen_stop_confirmed: true,
        }),
        expect.objectContaining({ idempotent: true, staffAuth: true }),
      ),
    );
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('KDS renders zero-PII/zero-price tickets, enforces 5s UNDO safety buffer before MARK_PACKED, and supports bilingual #29 cancel ack', async () => {
    vi.useFakeTimers();
    mockKdsStaffAndSse();

    const activePrep = makeKitchenOrder();
    const unackedCancel = makeKitchenOrder({
      id: 'kds-cancel-9',
      display_code: 'NLG-261212-209',
      status: 'CANCELLED_BY_COUNTER',
      version: 6,
      kds_cancel_acked_at: null,
      note_withheld: false,
      special_instructions: 'No onions',
    });

    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [activePrep, unackedCancel],
      pagination: { has_more: false, next_cursor: null },
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ ok: true });

    const { container } = render(
      <I18nProvider>
        <KitchenKdsPortal />
      </I18nProvider>,
    );

    await act(async () => {
      await Promise.resolve();
    });

    // Zero-PII & zero-price assertions across entire rendered KDS screen
    const renderedText = container.textContent ?? '';
    expect(renderedText).not.toMatch(/₹/);
    expect(renderedText).not.toMatch(/\+91\d{6,}/);
    expect(screen.getByText(/Cooking note withheld \(Zero-PII kitchen privacy guard\)/i)).toBeInTheDocument();

    // Bilingual English + Telugu Cancel Overlay + #29 idempotent ack-cancel
    expect(screen.getByText(/ORDER CANCELLED — STOP COOKING!/i)).toBeInTheDocument();
    expect(screen.getByText(/ఆర్డర్ రద్దు చేయబడింది — వంట ఆపండి!/i)).toBeInTheDocument();

    const ackBtn = screen.getByRole('button', {
      name: /ACKNOWLEDGE & STOP COOKING \/ వంట ఆపండి · సరే/i,
    });
    await act(async () => {
      fireEvent.click(ackBtn);
    });
    expect(postSpy).toHaveBeenCalledWith(
      `/orders/${unackedCancel.id}/ack-cancel`,
      {},
      expect.objectContaining({ idempotent: true, staffAuth: true }),
    );

    // 5-second MARK_PACKED safety countdown + UNDO test
    postSpy.mockClear();
    const markPackedBtn = screen.getByRole('button', { name: /MARK PACKED \(5s\)/i });
    fireEvent.click(markPackedBtn);

    expect(screen.getAllByText(/PACKING IN 5s\.\.\./i).length).toBeGreaterThanOrEqual(1);
    expect(postSpy).not.toHaveBeenCalled();

    // Clicking UNDO cancels pending MARK_PACKED even after 6 seconds
    fireEvent.click(screen.getAllByRole('button', { name: 'UNDO' })[0]!);
    await act(async () => {
      vi.advanceTimersByTime(6000);
    });
    expect(postSpy).not.toHaveBeenCalled();

    // Re-arm MARK_PACKED (5s) and let full 5 seconds elapse -> fires #28 MARK_PACKED
    fireEvent.click(screen.getByRole('button', { name: /MARK PACKED \(5s\)/i }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5100);
    });
    expect(postSpy).toHaveBeenCalledWith(
      `/orders/${activePrep.id}/transition`,
      {
        event: 'MARK_PACKED',
        expected_version: activePrep.version,
      },
      expect.objectContaining({ idempotent: true, staffAuth: true }),
    );
  });
});
