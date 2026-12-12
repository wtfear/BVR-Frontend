import { lazy, Suspense } from 'react';
import { SkeletonCard } from '../../components/ui/StatePrimitives';
import { CustomerCartProvider } from './CustomerCartContext';
import { CustomerMenuPage } from './CustomerMenuPage';
import type { CustomerStubView } from './CustomerStubPages';

export type CustomerRouteView =
  | 'menu'
  | 'checkout'
  | 'order-return'
  | CustomerStubView;

interface CustomerPortalProps {
  view: CustomerRouteView;
  orderId?: string;
}

const CheckoutPage = lazy(() =>
  import('./CheckoutPage').then((m) => ({ default: m.CheckoutPage })),
);
const OrderReturnPage = lazy(() =>
  import('./OrderReturnPage').then((m) => ({ default: m.OrderReturnPage })),
);
const CustomerStubPage = lazy(() =>
  import('./CustomerStubPages').then((m) => ({ default: m.CustomerStubPage })),
);

function CustomerSubFallback() {
  return (
    <div className="min-h-screen w-full bg-royal-ivory px-4 py-8">
      <div className="mx-auto max-w-[390px]">
        <SkeletonCard lines={3} />
      </div>
    </div>
  );
}

export default function CustomerPortal({ view, orderId }: CustomerPortalProps) {
  return (
    <CustomerCartProvider>
      {view === 'menu' ? (
        <CustomerMenuPage />
      ) : (
        <Suspense fallback={<CustomerSubFallback />}>
          {view === 'checkout' ? (
            <CheckoutPage />
          ) : view === 'order-return' ? (
            <OrderReturnPage />
          ) : (
            <CustomerStubPage view={view} orderId={orderId} />
          )}
        </Suspense>
      )}
    </CustomerCartProvider>
  );
}
