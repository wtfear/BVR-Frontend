import { Link } from 'wouter';
import { FssaiIcon } from '../../components/ui/FssaiIcon';
import { ReceiptIcon } from '../../components/ui/Icons';
import { SkeletonCard } from '../../components/ui/StatePrimitives';
import { LanguageToggle, useI18n } from '../../i18n/I18nProvider';

export type CustomerRouteView =
  | 'menu'
  | 'checkout'
  | 'order-return'
  | 'order-tracker'
  | 'doorstep-pay'
  | 'about'
  | 'contact'
  | 'privacy-policy'
  | 'terms'
  | 'refund-policy';

interface CustomerPortalProps {
  view: CustomerRouteView;
  orderId?: string;
}

const VIEW_LABELS: Record<CustomerRouteView, { title: string; phaseNote: string }> = {
  menu: {
    title: 'Direct Delivery Menu',
    phaseNote: 'Phase F1 will mount the hairline Royal Ivory menu, Veg filter, and floating checkout dock.',
  },
  checkout: {
    title: 'Checkout & Nalgonda Address',
    phaseNote: 'Phase F1 will mount the cart summary, landmark-first address form, DPDP consent, and Cashfree/COD flow.',
  },
  'order-return': {
    title: 'Verifying UPI Payment',
    phaseNote: 'Phase F1 will mount Cashfree return polling and switch-to-COD / retry actions.',
  },
  'order-tracker': {
    title: 'Live Order Tracker',
    phaseNote: 'Phase F1 will mount the 2B stage rail, cookie-gated 4-digit Delivery PIN, GST invoice, and 7-day rating.',
  },
  'doorstep-pay': {
    title: 'Doorstep UPI Payment',
    phaseNote: 'Phase F1/F4 will mount the public zero-PII Cashfree hosted doorstep UPI flow.',
  },
  about: {
    title: 'About Nagaraju Restaurant',
    phaseNote: 'Public KYC & statutory restaurant information (Near Shivaji Statue, Nalgonda).',
  },
  contact: {
    title: 'Contact & Support',
    phaseNote: 'Public KYC contact details for Nagaraju Restaurant Direct Delivery.',
  },
  'privacy-policy': {
    title: 'Privacy Policy (DPDP Act 2023)',
    phaseNote: 'Public DPDP Act 2023 Rule 3 notice and data retention details.',
  },
  terms: {
    title: 'Terms & Conditions',
    phaseNote: 'Public direct-delivery ordering terms for Nagaraju Restaurant.',
  },
  'refund-policy': {
    title: 'Cancellation & Refund Policy',
    phaseNote: 'Public Cashfree standard/instant refund timelines and order cancellation terms.',
  },
};

export default function CustomerPortal({ view, orderId }: CustomerPortalProps) {
  const { t, locale } = useI18n();
  const meta = VIEW_LABELS[view];

  return (
    <div className="min-h-screen w-full bg-royal-ivory text-dark-espresso">
      <header className="sticky top-0 z-30 border-b border-antique-gold bg-dark-espresso px-4 py-3 text-royal-ivory">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <div className="min-w-0">
            <Link href="/" className="no-underline">
              <span className="block font-brand text-lg font-bold tracking-wide text-champagne-gold">
                {t('brandName')}
              </span>
            </Link>
            <span className="mt-0.5 flex items-center gap-1.5 text-xs text-royal-ivory/90">
              <span className="inline-block h-2 w-2 rounded-full bg-veg-green" aria-hidden="true" />
              <span>{t('restaurantName')}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <Link
              href="/checkout"
              aria-label="Checkout"
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-antique-gold/50 text-champagne-gold hover:bg-burnt-brown"
            >
              <ReceiptIcon size={18} />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 py-6 space-y-4">
        <div className="border-b border-antique-gold/35 pb-4">
          <div className="flex items-center gap-2">
            <FssaiIcon dietType="VEG" size={16} />
            <FssaiIcon dietType="NON_VEG" size={16} />
            <span className="text-xs font-semibold uppercase tracking-wide text-royal-gold tabular-nums">
              {locale === 'te' ? 'ఫేజ్ F0 షెల్' : 'Phase F0 Shell'}
            </span>
          </div>
          <h1 className="mt-2 mb-0 font-brand text-2xl font-bold text-dark-espresso">
            {meta.title}
          </h1>
          {orderId ? (
            <p className="mt-1 mb-0 font-mono text-xs font-bold text-rust-brown tabular-nums">
              Order ID: {orderId}
            </p>
          ) : null}
          <p className="mt-2 mb-0 text-sm text-muted-ink">{meta.phaseNote}</p>
        </div>

        <SkeletonCard lines={2} />
      </main>
    </div>
  );
}
