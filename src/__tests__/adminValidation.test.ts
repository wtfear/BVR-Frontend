import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import type { PrintSlipConfig } from '../api/types';
import { I18nProvider } from '../i18n/I18nProvider';
import { AdminCustomersPage } from '../portals/admin/AdminCustomersPage';
import { validatePrintSlipConfig } from '../portals/admin/adminUtils';

function validPrintSlipConfig(): PrintSlipConfig {
  return {
    bill: {
      header_name: 'BANGARU VAKILI - NAGARAJU RESTAURANT',
      address_line: 'Shivaji Nagar, Nalgonda 508001',
      phone_line: 'Support: 90000 00000',
      support_url: 'https://order.nagarajurestaurant.in',
      footer_lines: ['Thank you for ordering direct!'],
      show_note: true,
      show_landmark: true,
    },
    kot: {
      title: 'KITCHEN ORDER TICKET',
      footer_line: 'CHECK ITEMS BEFORE PACKING',
      buzzer: { beeps: 2, length: 3 },
      copies: 1,
    },
  };
}

describe('Admin Print Slip Guardrails & DPDP Customer Controls', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validatePrintSlipConfig accepts clean English ASCII configs and rejects Telugu/non-ASCII, statutory words on bill, and prices/phones on KOT', () => {
    expect(validatePrintSlipConfig(validPrintSlipConfig())).toEqual([]);

    const nonAscii = validPrintSlipConfig();
    nonAscii.bill.header_name = 'బంగారు వాకిలి';
    expect(validatePrintSlipConfig(nonAscii).some((e) => /ASCII/i.test(e))).toBe(true);

    const statutoryLeak = validPrintSlipConfig();
    statutoryLeak.bill.footer_lines = ['GSTIN 36ABCDE1234F1Z5 · PREPAID'];
    expect(
      validatePrintSlipConfig(statutoryLeak).some((e) => /GSTIN|FSSAI|Prepaid/i.test(e)),
    ).toBe(true);

    const kotPriceLeak = validPrintSlipConfig();
    kotPriceLeak.kot.title = 'Rs 250 Biryani';
    expect(
      validatePrintSlipConfig(kotPriceLeak).some((e) => /prices|currency/i.test(e)),
    ).toBe(true);

    const kotPhoneLeak = validPrintSlipConfig();
    kotPhoneLeak.kot.footer_line = 'Call 9848012345';
    expect(
      validatePrintSlipConfig(kotPhoneLeak).some((e) => /phone numbers/i.test(e)),
    ).toBe(true);
  });

  it('AdminCustomersPage looks up via POST body (never query strings) and gates #76 anonymization behind exact typed ANONYMIZE', async () => {
    const getSpy = vi.spyOn(apiClient, 'get');
    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((path) => {
      if (path === '/admin/customers') {
        return Promise.resolve({
          customers: [
            {
              id: 'cust-42',
              name: 'Venkat Rao',
              phone_e164: '+919848012345',
              delivered_orders_count: 5,
              total_spent_paise: 245000,
              cod_eligible: true,
            },
          ],
        });
      }
      if (path === '/admin/customers/cust-42/anonymize') {
        return Promise.resolve({
          customer_id: 'cust-42',
          anonymized_at: '2026-12-12T12:30:00Z',
          orders_scrubbed: 5,
        });
      }
      throw new Error(`Unexpected POST ${path}`);
    });

    const user = userEvent.setup();
    render(React.createElement(I18nProvider, null, React.createElement(AdminCustomersPage)));

    const searchInput = screen.getByPlaceholderText(
      /Exact mobile \(\+91XXXXXXXXXX\) or order code/i,
    );
    await user.type(searchInput, '9848012345');
    await user.click(screen.getByRole('button', { name: 'Lookup Customer' }));

    await waitFor(() =>
      expect(postSpy).toHaveBeenCalledWith(
        '/admin/customers',
        { action: 'LOOKUP', query: '9848012345' },
        { staffAuth: true },
      ),
    );
    expect(getSpy).not.toHaveBeenCalled();

    await screen.findByText(/Mobile: \+919848012345/i);
    await user.click(screen.getByRole('button', { name: /Anonymize Customer PII \(#76\)/i }));

    const confirmBtn = screen.getByRole('button', {
      name: 'Confirm Irreversible Erasure',
    });
    expect(confirmBtn).toBeDisabled();

    const confirmInput = screen.getByPlaceholderText('ANONYMIZE');
    await user.type(confirmInput, 'anonymize');
    expect(confirmBtn).toBeDisabled();

    await user.clear(confirmInput);
    await user.type(confirmInput, 'ANONYMIZE');
    expect(confirmBtn).toBeEnabled();

    await user.click(confirmBtn);
    await waitFor(() =>
      expect(postSpy).toHaveBeenCalledWith(
        '/admin/customers/cust-42/anonymize',
        expect.objectContaining({ reason: expect.any(String) }),
        expect.objectContaining({ idempotent: true, staffAuth: true }),
      ),
    );
  });
});
