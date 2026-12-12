import { Link } from 'wouter';
import { ChevronLeftIcon } from '../../components/ui/Icons';
import { SkeletonCard } from '../../components/ui/StatePrimitives';
import { LanguageToggle, useI18n } from '../../i18n/I18nProvider';

export type CustomerStubView =
  | 'order-tracker'
  | 'doorstep-pay'
  | 'about'
  | 'contact'
  | 'privacy-policy'
  | 'terms'
  | 'refund-policy';

const STUB_COPY: Record<CustomerStubView, { title: string; body: string }> = {
  'order-tracker': {
    title: 'Live Order Tracker',
    body: 'Phase F2 will mount the PRINTER_KOT/KDS progress rail, cookie-gated 4-digit Delivery PIN, GST invoice modal, and 7-day 5-star rating.',
  },
  'doorstep-pay': {
    title: 'Doorstep UPI Payment',
    body: 'Phase F2/F4 will mount the zero-PII Cashfree hosted doorstep UPI QR flow.',
  },
  about: {
    title: 'About Nagaraju Restaurant (Bangaru Vakili)',
    body: 'Direct-delivery service operating near Shivaji Statue, Nalgonda, Telangana.',
  },
  contact: {
    title: 'Contact & Support',
    body: 'Nagaraju Restaurant, Near Shivaji Statue, Nalgonda, Telangana.',
  },
  'privacy-policy': {
    title: 'Privacy Policy (DPDP Act 2023)',
    body: 'Customer name, 10-digit mobile number, and delivery address are collected solely to fulfill food delivery orders, send WhatsApp transactional updates, and satisfy statutory tax recordkeeping.',
  },
  terms: {
    title: 'Terms & Conditions',
    body: 'Direct-delivery orders are fulfilled within active Nalgonda delivery zones during restaurant hours.',
  },
  'refund-policy': {
    title: 'Cancellation & Refund Policy',
    body: 'Cancelled or rejected prepaid orders trigger automatic 100% Cashfree refunds.',
  },
};

export function CustomerStubPage({
  view,
  orderId,
}: {
  view: CustomerStubView;
  orderId?: string;
}) {
  const { t } = useI18n();
  const info = STUB_COPY[view];

  return (
    <div className="min-h-screen w-full bg-royal-ivory text-dark-espresso">
      <header className="sticky top-0 z-30 border-b border-antique-gold bg-dark-espresso px-4 py-3 text-royal-ivory">
        <div className="mx-auto flex max-w-[390px] items-center justify-between gap-2">
          <Link href="/" className="inline-flex items-center gap-2 text-champagne-gold no-underline">
            <ChevronLeftIcon size={20} />
            <span className="font-brand text-base font-bold">{t('brandName')}</span>
          </Link>
          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto max-w-[390px] px-4 py-6 space-y-4">
        <section className="rounded-[10px] border border-antique-gold/35 bg-crisp-white p-5 shadow-[var(--shadow-warm)]">
          <h1 className="m-0 font-brand text-xl font-bold text-dark-espresso">{info.title}</h1>
          {orderId ? (
            <p className="mt-1 mb-0 font-mono text-xs font-bold text-rust-brown tabular-nums">
              Order ID: {orderId}
            </p>
          ) : null}
          <p className="mt-2 mb-0 text-sm text-muted-ink leading-relaxed">{info.body}</p>
        </section>

        {view === 'order-tracker' || view === 'doorstep-pay' ? <SkeletonCard lines={3} /> : null}
      </main>
    </div>
  );
}
