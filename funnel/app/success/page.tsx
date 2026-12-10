import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { UpsellModal } from '@/components/UpsellModal';
import { entitlementsFor, fulfillCheckoutSession } from '@/lib/orders';
import { PRODUCTS, UPSELL, UPSELL_WINDOW_MINUTES, formatPrice } from '@/lib/products';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Order confirmed', robots: { index: false } };

// Step 5: Stripe sends buyers here. We fulfill right away (the webhook may not have
// arrived yet; fulfillment is idempotent) and show the one-click upsell.
export default async function SuccessPage({ searchParams }: { searchParams: { session_id?: string } }) {
  const sessionId = searchParams.session_id;
  if (!sessionId || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) redirect('/bundle');

  const order = await fulfillCheckoutSession(sessionId).catch((e) => {
    console.error('success page fulfillment failed:', e instanceof Error ? e.message : e);
    return null;
  });

  if (!order) {
    return (
      <div className="wrap max-w-xl py-16">
        <div className="card text-center">
          <h1 className="text-3xl">Your payment is processing ⏳</h1>
          <p className="mt-3 text-plum/80">
            Some payment methods take a moment to confirm. We&apos;ll email your download link as soon as it does. You can
            also refresh this page in a minute.
          </p>
        </div>
      </div>
    );
  }

  const owned = await entitlementsFor(order.id);
  const minutesLeft = UPSELL_WINDOW_MINUTES - (Date.now() - new Date(order.created_at).getTime()) / 60000;
  const showUpsell = minutesLeft > 0 && !owned.some((e) => e.product_id === UPSELL);
  if (!showUpsell) redirect(`/download/${order.token}`);

  const upsell = PRODUCTS[UPSELL];
  return (
    <div className="wrap max-w-xl py-16">
      <div className="card text-center">
        <p className="text-5xl">🎉</p>
        <h1 className="mt-3 text-3xl">Payment confirmed!</h1>
        <p className="mt-3 text-plum/80">Your files are ready. We also emailed your private download link to {order.email}.</p>
        <Link href={`/download/${order.token}`} className="btn mt-6">Go to my downloads</Link>
      </div>
      <UpsellModal
        token={order.token}
        name={upsell.name}
        description={upsell.description}
        price={formatPrice(upsell.priceCents)}
        minutesLeft={minutesLeft}
      />
    </div>
  );
}
