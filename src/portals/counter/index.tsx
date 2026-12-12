import { Link } from 'wouter';
import { SkeletonCard } from '../../components/ui/StatePrimitives';
import { useI18n } from '../../i18n/I18nProvider';

export type CounterRouteView = 'board' | 'settlements' | 'menu' | 'history';

interface CounterPortalProps {
  view: CounterRouteView;
}

const COUNTER_VIEWS: Record<CounterRouteView, { title: string; route: string }> = {
  board: { title: 'Counter Rush Board (ST-13)', route: '/counter' },
  settlements: { title: 'End-of-Shift Cash Settlements', route: '/counter/settlements' },
  menu: { title: 'Counter Item Availability', route: '/counter/menu' },
  history: { title: 'Today Closed Orders & Reprint', route: '/counter/history' },
};

export default function CounterPortal({ view }: CounterPortalProps) {
  const { t } = useI18n();
  const meta = COUNTER_VIEWS[view];

  return (
    <div className="min-h-screen w-full bg-warm-ivory text-dark-espresso flex flex-col">
      <header className="min-h-[52px] border-b border-antique-gold bg-dark-espresso px-4 py-2 text-royal-ivory flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-brand text-lg font-bold tracking-wide text-champagne-gold">
            {t('brandName')}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-royal-ivory/90">
            · COUNTER
          </span>
          <span className="rounded bg-champagne-gold px-2 py-0.5 text-xs font-bold text-dark-espresso">
            PRINTER_KOT
          </span>
        </div>

        <nav aria-label="Counter navigation" className="flex items-center gap-3 text-xs font-semibold">
          <Link href="/counter" className="text-royal-ivory hover:text-champagne-gold no-underline">
            Board
          </Link>
          <Link
            href="/counter/settlements"
            className="text-royal-ivory hover:text-champagne-gold no-underline"
          >
            Settlements
          </Link>
          <Link href="/counter/menu" className="text-royal-ivory hover:text-champagne-gold no-underline">
            Quick OOS
          </Link>
          <Link
            href="/counter/history"
            className="text-royal-ivory hover:text-champagne-gold no-underline"
          >
            History
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1366px] flex-1 p-4 space-y-4">
        <div className="rounded-[10px] border border-antique-gold/30 bg-crisp-white p-4">
          <h1 className="m-0 font-brand text-xl font-bold text-dark-espresso">{meta.title}</h1>
          <p className="mt-1 mb-0 text-xs text-muted-ink tabular-nums">
            Phase F0 Shell · {meta.route} · Auth via /pair (A-15)
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
        </div>
      </main>
    </div>
  );
}
