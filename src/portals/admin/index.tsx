import { Link } from 'wouter';
import { SkeletonCard } from '../../components/ui/StatePrimitives';
import { useI18n } from '../../i18n/I18nProvider';

export type AdminRouteView =
  | 'dashboard'
  | 'menu'
  | 'zones'
  | 'reports'
  | 'ratings'
  | 'health';

interface AdminPortalProps {
  view: AdminRouteView;
}

const ADMIN_NAV: ReadonlyArray<{ view: AdminRouteView; href: string; label: string }> = [
  { view: 'dashboard', href: '/admin', label: 'Dashboard' },
  { view: 'menu', href: '/admin/menu', label: 'Menu & Variants' },
  { view: 'zones', href: '/admin/zones', label: 'Delivery Zones' },
  { view: 'reports', href: '/admin/reports', label: 'GST & Reports' },
  { view: 'ratings', href: '/admin/ratings', label: 'Ratings' },
  { view: 'health', href: '/admin/health', label: 'System Health' },
];

const VIEW_NOTES: Record<AdminRouteView, string> = {
  dashboard: 'Executive KPIs, live order overview, store hours, and paired terminals.',
  menu: 'Categories, items, universal portion variants, WebP upload, and bulk JSON import.',
  zones: 'Radius geofence editor (center lat/lng + radius_m), MOV, and delivery fee rules.',
  reports: 'Daily ledger, CA GST CSV export, store settings, and DPDP customer anonymize.',
  ratings: '30-day delivery rating breakdown and <= 2 star callback queue.',
  health: 'RDS PG16, pg-boss queues, ST-13 dual printers, Meta WA breaker, and Lightsail RSS.',
};

export default function AdminPortal({ view }: AdminPortalProps) {
  const { t } = useI18n();
  const current = ADMIN_NAV.find((n) => n.view === view) ?? ADMIN_NAV[0]!;

  return (
    <div className="min-h-screen w-full bg-royal-ivory text-dark-espresso flex flex-col md:flex-row">
      <aside className="w-full md:w-[220px] shrink-0 bg-dark-espresso text-royal-ivory border-b md:border-b-0 md:border-r border-antique-gold/40 p-4">
        <div className="border-b border-antique-gold/30 pb-3">
          <span className="block font-brand text-lg font-bold tracking-wide text-champagne-gold">
            {t('brandName')}
          </span>
          <span className="text-[11px] font-bold uppercase tracking-widest text-royal-ivory/75">
            Admin Console
          </span>
        </div>

        <nav aria-label="Admin navigation" className="mt-4 flex flex-wrap md:flex-col gap-1">
          {ADMIN_NAV.map((item) => {
            const active = item.view === view;
            return (
              <Link
                key={item.view}
                href={item.href}
                className={`block rounded-md px-3 py-2 text-sm font-semibold no-underline transition-colors ${
                  active
                    ? 'border-l-[3px] border-golden-champagne bg-burnt-brown text-royal-ivory'
                    : 'text-royal-ivory/85 hover:bg-burnt-brown/50 hover:text-champagne-gold'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 p-6 space-y-4">
        <div className="rounded-[10px] border border-antique-gold/30 bg-crisp-white p-5 shadow-[var(--shadow-warm)]">
          <span className="text-xs font-bold uppercase tracking-wider text-royal-gold">
            Phase F0 · Admin Shell
          </span>
          <h1 className="mt-1 mb-0 font-brand text-2xl font-bold text-dark-espresso">
            {current.label}
          </h1>
          <p className="mt-1.5 mb-0 text-sm text-muted-ink">{VIEW_NOTES[view]}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      </main>
    </div>
  );
}
