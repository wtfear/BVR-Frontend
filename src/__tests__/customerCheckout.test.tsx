import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { I18nProvider } from '../i18n/I18nProvider';
import { CheckoutPage } from '../portals/customer/CheckoutPage';
import {
  CustomerCartProvider,
  readCheckoutDraft,
  readStoredPaymentAttempt,
  readStoredSessionId,
  writeStoredPaymentAttempt,
  writeStoredSessionId,
} from '../portals/customer/CustomerCartContext';
import { OrderReturnPage } from '../portals/customer/OrderReturnPage';

const TEST_SID = '11111111-1111-4111-8111-111111111111';
const TEST_AID = '22222222-2222-4222-8222-222222222222';
const TEST_OID = '33333333-3333-4333-8333-333333333333';
const TEST_ZONE_ID = '44444444-4444-4444-8444-444444444444';
const TEST_VARIANT_ID = '55555555-5555-4555-8555-555555555555';

function seedCart(unitPricePaise = 28000, qty = 1) {
  window.localStorage.setItem(
    'bvr_cart_v1',
    JSON.stringify({
      items: {
        [TEST_VARIANT_ID]: {
          variant_id: TEST_VARIANT_ID,
          item_id: 'item-biryani',
          name: 'Chicken Dum Biryani',
          name_te: 'చికెన్ దమ్ బిర్యానీ',
          variant_label: 'Full',
          variant_label_te: 'ఫుల్',
          diet_type: 'NON_VEG',
          unit_price_paise: unitPricePaise,
          qty,
        },
      },
      special_instructions: 'Extra mirchi',
    }),
  );
}

describe('Customer Checkout & Order Return Flows', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/checkout');
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('keeps DPDP consent unchecked by default, blocks #6 details submit until checked, disables COD above ₹1,500 cap, and clears local state on A-12 logout', async () => {
    seedCart(160000, 1);
    writeStoredSessionId(TEST_SID);
    writeStoredPaymentAttempt({
      sid: TEST_SID,
      attempt_id: TEST_AID,
      gateway_order_id: 'cf-1',
      menu_version: 5,
    });

    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((path) => {
      if (path === '/store/availability') {
        return Promise.resolve({ state: 'OPEN', checkout_allowed: true });
      }
      if (path === '/zones') {
        return Promise.resolve({
          zones: [
            {
              id: TEST_ZONE_ID,
              name: 'Ramagiri',
              area_tag: 'Ramagiri',
              delivery_fee_paise: 2500,
              min_order_value_paise: 14900,
              free_delivery_above_paise: 39900,
              est_delivery_min: 30,
              center_lat: 17.0575,
              center_lng: 79.2684,
              radius_m: 5000,
            },
          ],
        });
      }
      if (path === '/customer/me') {
        return Promise.resolve({
          customer_id: 'cust-1',
          name: 'Ravi Teja',
          phone_masked: '+91******4321',
          saved_addresses: [
            {
              id: 'addr-1',
              label: 'Home',
              house_no: '4-2-101',
              colony_or_street: 'Ramagiri Colony',
              landmark: 'Near Shivaji Statue',
              area_tag: 'Ramagiri',
              zone_id: TEST_ZONE_ID,
            },
          ],
          cod_eligible: true,
        });
      }
      if (path === '/customer/addresses') {
        return Promise.resolve({
          addresses: [
            {
              id: 'addr-1',
              label: 'Home',
              house_no: '4-2-101',
              colony_or_street: 'Ramagiri Colony',
              landmark: 'Near Shivaji Statue',
              area_tag: 'Ramagiri',
              zone_id: TEST_ZONE_ID,
            },
          ],
        });
      }
      throw new Error(`Unexpected GET ${path}`);
    });

    const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      session_id: TEST_SID,
      status: 'CART',
      menu_version: 5,
      lines: [],
      special_instructions: null,
      zone_id: TEST_ZONE_ID,
      pricing: {
        subtotal_paise: 160000,
        packaging_fee_paise: 0,
        delivery_fee_paise: 0,
        taxable_value_paise: 152381,
        cgst_paise: 3810,
        sgst_paise: 3810,
        round_off_paise: -1,
        total_paise: 160000,
        gst_mode: 'INCLUSIVE',
      },
      eta_min: 30,
      eta_label: '30 min',
      expires_at: '2026-12-12T23:59:00Z',
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((path) => {
      if (path.endsWith('/details')) {
        return Promise.resolve({
          status: 'PAYMENT_METHOD',
          zone_id: TEST_ZONE_ID,
          area_tag: 'Ramagiri',
          pricing: {
            subtotal_paise: 160000,
            packaging_fee_paise: 0,
            delivery_fee_paise: 0,
            taxable_value_paise: 152381,
            cgst_paise: 3810,
            sgst_paise: 3810,
            round_off_paise: -1,
            total_paise: 160000,
            gst_mode: 'INCLUSIVE',
          },
          cod_unlocked_via_cookie: true,
        });
      }
      if (path === '/customer/logout') {
        return Promise.resolve(undefined);
      }
      throw new Error(`Unexpected POST ${path}`);
    });

    const user = userEvent.setup();
    render(
      <I18nProvider>
        <CustomerCartProvider>
          <CheckoutPage />
        </CustomerCartProvider>
      </I18nProvider>,
    );

    await screen.findByText(/Signed in as Ravi Teja/i);
    await waitFor(() => expect(patchSpy).toHaveBeenCalled());

    const dpdpCheckbox = screen.getByRole('checkbox', {
      name: /I consent to Nagaraju Restaurant collecting my name/i,
    }) as HTMLInputElement;
    expect(dpdpCheckbox.checked).toBe(false);

    const continueBtn = screen.getByRole('button', { name: /Continue to Payment/i });
    expect(continueBtn).toBeDisabled();

    // Fill 10-digit mobile required for #6
    const phoneInput = screen.getByPlaceholderText('98480 12345');
    await user.clear(phoneInput);
    await user.type(phoneInput, '9848012345');

    // Still disabled without DPDP consent
    expect(continueBtn).toBeDisabled();
    expect(postSpy).not.toHaveBeenCalledWith(expect.stringContaining('/details'), expect.anything(), expect.anything());

    // Accept DPDP consent -> Continue unlocks and opens Step 2
    await user.click(dpdpCheckbox);
    expect(continueBtn).toBeEnabled();
    await user.click(continueBtn);

    await screen.findByText(/Step 2 of 2/i);
    expect(screen.getByText(/Orders above ₹1,500 require online UPI payment\./i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Place COD Order|Verify & Continue COD/i }),
    ).toBeNull();

    // Go back to Step 1 and click A-12 "Not you? Clear saved details"
    await user.click(screen.getByRole('button', { name: 'Back to checkout details' }));
    await user.click(screen.getByRole('button', { name: /Not you\? Clear saved details/i }));

    await waitFor(() =>
      expect(postSpy).toHaveBeenCalledWith('/customer/logout', {}, { staffAuth: false }),
    );
    const clearedCart = JSON.parse(window.localStorage.getItem('bvr_cart_v1') || '{}') as {
      items?: Record<string, unknown>;
      special_instructions?: string;
    };
    expect(clearedCart.items).toEqual({});
    expect(clearedCart.special_instructions).toBe('');
    expect(readCheckoutDraft().phone).toBe('');
    expect(readStoredSessionId()).toBeNull();
    expect(readStoredPaymentAttempt()).toBeNull();
    expect(getSpy).toHaveBeenCalled();
  });

  it('OrderReturnPage polls #12 with backoff on PENDING and only navigates when order_id is returned', async () => {
    vi.useFakeTimers();
    seedCart(28000, 1);
    window.history.replaceState({}, '', `/order/return?sid=${TEST_SID}&aid=${TEST_AID}`);

    vi.spyOn(apiClient, 'get').mockImplementation((path) => {
      if (path === '/customer/me') return Promise.reject(new Error('401'));
      if (path === '/menu') return Promise.resolve({ menu_version: 5, categories: [] });
      throw new Error(`Unexpected GET ${path}`);
    });

    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValueOnce({
        attempt_status: 'PENDING',
        order_id: null,
      })
      .mockResolvedValueOnce({
        attempt_status: 'PAID',
        order_id: TEST_OID,
        status_token: 'tok-xyz',
      });

    render(
      <I18nProvider>
        <CustomerCartProvider>
          <OrderReturnPage />
        </CustomerCartProvider>
      </I18nProvider>,
    );

    // First poll runs immediately -> still on /order/return because order_id is null
    await act(async () => {
      await Promise.resolve();
    });
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).toHaveBeenCalledWith(
      `/payments/${TEST_AID}/poll-cashfree`,
      {},
      { staffAuth: false },
    );
    expect(window.location.pathname).toBe('/order/return');

    // Advance past 2,000ms first backoff timer -> second poll returns order_id and navigates
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(postSpy).toHaveBeenCalledTimes(2);
    expect(window.location.pathname).toBe(`/order/${TEST_OID}`);
    expect(window.location.search).toBe('?t=tok-xyz');
  });
});
