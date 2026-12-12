import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { SkeletonCard } from '../../components/ui/StatePrimitives';
import { LanguageToggle, useI18n } from '../../i18n/I18nProvider';
import { getDeliveryDb } from './db';

export type DeliveryRouteView = 'active' | 'history';

interface DeliveryPortalProps {
  view: DeliveryRouteView;
}

export default function DeliveryPortal({ view }: DeliveryPortalProps) {
  const { t } = useI18n();
  const [queuedCount, setQueuedCount] = useState<number>(0);

  useEffect(() => {
    let active = true;
    const db = getDeliveryDb();
    void db.offlineHandovers
      .where('sync_status')
      .equals('PENDING')
      .count()
      .then((count) => {
        if (active) setQueuedCount(count);
      })
      .catch(() => {
        // Ignore IndexedDB unavailability in restricted environments.
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen w-full bg-royal-ivory text-dark-espresso">
      <header className="sticky top-0 z-30 border-b border-antique-gold bg-dark-espresso px-4 py-3 text-royal-ivory">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2">
          <div>
            <span className="block font-brand text-lg font-bold tracking-wide text-champagne-gold">
              {t('brandName')} · RIDER
            </span>
            <span className="text-xs text-royal-ivory/90 tabular-nums">
              Offline Queue: {queuedCount}
            </span>
          </div>
          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 py-5 space-y-4">
        <div className="flex items-center justify-between rounded-[10px] border border-antique-gold/40 bg-soft-cream px-4 py-3">
          <h1 className="m-0 text-base font-extrabold text-dark-espresso">
            {view === 'history' ? 'Completed Deliveries' : 'Active Delivery Bags'}
          </h1>
          <Link
            href={view === 'history' ? '/delivery' : '/delivery/history'}
            className="text-sm font-bold text-burnt-brown"
          >
            {view === 'history' ? 'Active Bags' : 'History'}
          </Link>
        </div>

        <SkeletonCard lines={3} />
      </main>
    </div>
  );
}
