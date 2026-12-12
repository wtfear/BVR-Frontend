import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ApiClientError, apiClient } from '../../api/client';
import type {
  CodInitResponse,
  OrderPlacedResponse,
  PollCashfreeResponse,
  PrepaidRetryResponse,
} from '../../api/types';
import { ChevronLeftIcon } from '../../components/ui/Icons';
import { ErrorBanner, SkeletonCard } from '../../components/ui/StatePrimitives';
import { LanguageToggle, useI18n } from '../../i18n/I18nProvider';
import { CUSTOMER_COPY } from './copy';
import {
  clearCheckoutDraft,
  readStoredPaymentAttempt,
  useCustomerCart,
  writeStoredPaymentAttempt,
} from './CustomerCartContext';
import { formatApiError } from './format';
import { launchCashfreeCheckout } from './sdk';
import { TurnstileWidget } from './TurnstileWidget';

export function OrderReturnPage() {
  const { locale } = useI18n();
  const copy = CUSTOMER_COPY[locale];
  const [, setLocation] = useLocation();
  const { menuVersion, clearCart } = useCustomerCart();

  const stored = readStoredPaymentAttempt();
  const search = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const sid = search?.get('sid') || stored?.sid || '';
  const aid = search?.get('aid') || stored?.attempt_id || '';
  const activeMenuVersion = stored?.menu_version ?? menuVersion;

  const [polling, setPolling] = useState(true);
  const [pollStatus, setPollStatus] = useState<string>('PENDING');
  const [submitting, setSubmitting] = useState(false);
  const [errorBox, setErrorBox] = useState<{ code?: string; message: string } | null>(null);

  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [codOtpPending, setCodOtpPending] = useState(false);
  const [otp, setOtp] = useState('');
  const [codBlocked, setCodBlocked] = useState(false);

  const finalizeOrder = useCallback(
    (orderId: string, statusToken?: string) => {
      clearCart();
      clearCheckoutDraft();
      const qs = statusToken ? `?t=${encodeURIComponent(statusToken)}` : '';
      setLocation(`/order/${orderId}${qs}`);
    },
    [clearCart, setLocation],
  );

  const pollStatusOnce = useCallback(async () => {
    if (!aid) {
      setPolling(false);
      setPollStatus('MISSING');
      return;
    }
    setPolling(true);
    setErrorBox(null);
    try {
      const res = await apiClient.post<PollCashfreeResponse>(
        `/payments/${encodeURIComponent(aid)}/poll-cashfree`,
        {},
        { staffAuth: false },
      );
      setPollStatus(res.attempt_status);
      if (res.order_id) {
        finalizeOrder(res.order_id, res.status_token);
      }
    } catch (err) {
      setErrorBox(formatApiError(err, locale));
    } finally {
      setPolling(false);
    }
  }, [aid, finalizeOrder, locale]);

  useEffect(() => {
    void pollStatusOnce();
  }, [pollStatusOnce]);

  const handleRetryUpi = async () => {
    if (!sid) return;
    setSubmitting(true);
    setErrorBox(null);
    try {
      const res = await apiClient.post<PrepaidRetryResponse>(
        `/checkout/sessions/${encodeURIComponent(sid)}/prepaid/retry`,
        { menu_version: activeMenuVersion },
        { idempotent: true, staffAuth: false },
      );
      writeStoredPaymentAttempt({
        sid,
        attempt_id: res.attempt_id,
        gateway_order_id: res.gateway_order_id,
        payment_session_id: res.payment_session_id,
        menu_version: activeMenuVersion,
      });
      await launchCashfreeCheckout(res.payment_session_id);
      setLocation(
        `/order/return?sid=${encodeURIComponent(sid)}&aid=${encodeURIComponent(res.attempt_id)}`,
      );
    } catch (err) {
      setErrorBox(formatApiError(err, locale));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchToCod = async () => {
    if (!sid) return;
    setSubmitting(true);
    setErrorBox(null);
    try {
      const res = await apiClient.post<CodInitResponse>(
        `/checkout/sessions/${encodeURIComponent(sid)}/switch-cod`,
        {
          menu_version: activeMenuVersion,
          ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
        },
        { idempotent: true, staffAuth: false },
      );
      if ('order_id' in res) {
        finalizeOrder(res.order_id, res.status_token);
        return;
      }
      if (res.status === 'UPI_REQUIRED_FIRST_ORDER') {
        setCodBlocked(true);
        return;
      }
      if (res.status === 'COD_OTP_PENDING') {
        setCodOtpPending(true);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'TURNSTILE_FAILED') {
        setTurnstileResetKey((k) => k + 1);
      }
      setErrorBox(formatApiError(err, locale));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySwitchOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sid || !/^\d{6}$/.test(otp.trim())) {
      setErrorBox({ code: 'INVALID_OTP', message: 'Enter the 6-digit WhatsApp OTP.' });
      return;
    }
    setSubmitting(true);
    setErrorBox(null);
    try {
      const placed = await apiClient.post<OrderPlacedResponse>(
        `/checkout/sessions/${encodeURIComponent(sid)}/cod/verify-otp`,
        { otp: otp.trim() },
        { idempotent: true, staffAuth: false },
      );
      finalizeOrder(placed.order_id, placed.status_token);
    } catch (err) {
      setErrorBox(formatApiError(err, locale));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-royal-ivory text-dark-espresso">
      <header className="sticky top-0 z-30 border-b border-antique-gold bg-dark-espresso px-4 py-3 text-royal-ivory">
        <div className="mx-auto flex max-w-[390px] items-center justify-between gap-2">
          <Link href="/checkout" className="inline-flex items-center gap-2 text-champagne-gold no-underline">
            <ChevronLeftIcon size={20} />
            <span className="font-brand text-base font-bold">{copy.returnTitle}</span>
          </Link>
          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto max-w-[390px] px-4 py-6 space-y-4">
        {errorBox ? (
          <ErrorBanner
            code={errorBox.code}
            message={errorBox.message}
            onRetry={() => void pollStatusOnce()}
          />
        ) : null}

        {polling ? (
          <div className="space-y-3">
            <p className="m-0 text-sm font-semibold text-muted-ink">{copy.returnChecking}</p>
            <SkeletonCard lines={3} />
          </div>
        ) : (
          <section className="rounded-[10px] border border-antique-gold/40 bg-crisp-white p-5 shadow-[var(--shadow-warm)] space-y-4">
            <div>
              <span className="inline-block rounded-full bg-soft-cream px-2.5 py-0.5 text-xs font-bold text-rust-brown tabular-nums">
                Status: {pollStatus}
              </span>
              <h1 className="mt-2 mb-0 font-brand text-xl font-bold text-dark-espresso">
                {copy.returnFailedTitle}
              </h1>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => void pollStatusOnce()}
                className="min-h-11 w-full rounded-lg border border-antique-gold bg-royal-ivory px-4 py-2 text-sm font-bold text-dark-espresso hover:bg-soft-cream"
              >
                {copy.returnCheckAgain}
              </button>

              {sid ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleRetryUpi()}
                  className="min-h-12 w-full rounded-lg bg-burnt-brown px-4 py-2.5 text-sm font-bold text-royal-ivory hover:bg-burnt-brown-hover disabled:opacity-50"
                >
                  {submitting ? 'Retrying…' : copy.returnRetryUpi}
                </button>
              ) : null}
            </div>

            {sid && !codBlocked ? (
              codOtpPending ? (
                <form
                  onSubmit={(e) => void handleVerifySwitchOtp(e)}
                  className="space-y-3 border-t border-antique-gold/30 pt-3"
                >
                  <label htmlFor="switch-cod-otp" className="block text-xs font-bold">
                    Enter 6-digit WhatsApp OTP
                  </label>
                  <input
                    id="switch-cod-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="h-12 w-full rounded border border-antique-gold/60 bg-crisp-white px-3 text-center font-mono text-lg font-bold tracking-widest tabular-nums"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-12 w-full rounded-lg bg-burnt-brown px-4 py-2.5 text-sm font-bold text-royal-ivory"
                  >
                    {copy.verifyOtpBtn}
                  </button>
                </form>
              ) : (
                <div className="space-y-3 border-t border-antique-gold/30 pt-3">
                  <TurnstileWidget
                    resetKey={turnstileResetKey}
                    onToken={(tok) => setTurnstileToken(tok)}
                  />
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSwitchToCod()}
                    className="min-h-12 w-full rounded-lg border-2 border-burnt-brown bg-crisp-white px-4 py-2.5 text-sm font-bold text-burnt-brown hover:bg-warm-ivory disabled:opacity-50"
                  >
                    {copy.returnSwitchCod}
                  </button>
                </div>
              )
            ) : codBlocked ? (
              <p className="m-0 rounded bg-warm-ivory p-3 text-xs font-bold text-dark-espresso">
                {copy.codFirstOrderNotice}
              </p>
            ) : null}
          </section>
        )}
      </main>
    </div>
  );
}
