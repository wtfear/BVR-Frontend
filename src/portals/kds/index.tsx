import { SkeletonCard } from '../../components/ui/StatePrimitives';
import { LanguageToggle, useI18n } from '../../i18n/I18nProvider';

export default function KitchenKdsPortal() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen w-full bg-warm-ivory text-dark-espresso flex flex-col">
      <header className="min-h-[68px] border-b border-antique-gold bg-dark-espresso px-5 py-2.5 text-royal-ivory flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-brand text-xl font-bold tracking-wide text-champagne-gold">
            {t('brandName')}
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-royal-ivory/90">
            · KITCHEN KDS
          </span>
          <span className="rounded bg-champagne-gold px-2.5 py-0.5 text-xs font-bold text-dark-espresso">
            Phase-2 Activation Mode
          </span>
        </div>

        <div className="flex items-center gap-3">
          <LanguageToggle />
          <span className="inline-flex min-h-11 items-center rounded-full bg-veg-green px-4 text-xs font-extrabold text-crisp-white">
            ● KDS SHELL
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1366px] flex-1 p-5 space-y-4">
        <div className="rounded-[10px] border border-antique-gold/35 bg-crisp-white p-4">
          <h1 className="m-0 font-brand text-xl font-bold text-dark-espresso">
            Kitchen Display System (ST-A18 · 1366×768)
          </h1>
          <p className="mt-1 mb-0 text-sm text-muted-ink">
            Phase F0 Shell · Auth via /pair (A-15) · Greasy-hand &gt;= 64px action grid in Phase F5.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      </main>
    </div>
  );
}
