import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DownloadList } from '@/components/DownloadList';
import { filesFor, MAX_DOWNLOADS_PER_PRODUCT } from '@/lib/downloads';
import { entitlementsFor, orderByToken } from '@/lib/orders';
import { PRODUCTS, UPSELL, type ProductId } from '@/lib/products';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Your downloads', robots: { index: false, follow: false } };

const ORDER: ProductId[] = ['retro-bundle', 'commercial-license', 'retro-addon', 'free-3pack'];

// Step 6: the buyer's private download page.
export default async function DownloadPage({ params, searchParams }: { params: { token: string }; searchParams: { added?: string } }) {
  const order = await orderByToken(params.token);
  if (!order) notFound();

  if (order.status !== 'paid') {
    return (
      <div className="wrap max-w-xl py-16">
        <div className="card text-center">
          <h1 className="text-3xl">This order was refunded</h1>
          <p className="mt-3 text-plum/80">Its downloads are closed. If you think this is a mistake, reply to your receipt email.</p>
        </div>
      </div>
    );
  }

  const owned = await entitlementsFor(order.id);
  const products = ORDER.filter((p) => owned.some((e) => e.product_id === p));
  const files = await filesFor(products);

  return (
    <div className="wrap max-w-2xl space-y-8 py-12">
      <div className="text-center">
        <p className="eyebrow">Thank you, gorgeous 💖</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Your downloads</h1>
        <p className="mt-3 text-plum/80">
          Bookmark this page. It&apos;s your private link (we emailed it to {order.email} too).
        </p>
      </div>

      {searchParams.added === '1' && (
        <p className="rounded-2xl border-2 border-teal bg-teal/10 p-4 text-center font-semibold">
          ✨ {PRODUCTS[UPSELL].name} was added to this order!
        </p>
      )}

      {products.map((p) => (
        <section key={p} className="card space-y-4">
          <h2 className="font-sans text-xl font-bold">{PRODUCTS[p].name}</h2>
          <DownloadList files={files.filter((f) => f.product_id === p)} token={order.token} />
        </section>
      ))}

      <div className="card space-y-2 bg-blush/40 text-sm">
        <p className="font-bold">Tips</p>
        <ul className="list-disc space-y-1 pl-5 text-plum/80">
          <li>Big bundles come in a few parts so they download faster. Grab every part.</li>
          <li>On iPhone: tap Download, then open the zip in the Files app to unzip it.</li>
          <li>Each file can be downloaded up to {MAX_DOWNLOADS_PER_PRODUCT} times. Please don&apos;t share this link.</li>
        </ul>
      </div>
    </div>
  );
}
