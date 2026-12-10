import type { Metadata } from 'next';
import Link from 'next/link';
import { DownloadList } from '@/components/DownloadList';
import { PreviewGrid } from '@/components/PreviewGrid';
import { filesFor } from '@/lib/downloads';
import { leadByToken } from '@/lib/leads';
import { PREVIEWS } from '@/lib/content';
import { MAIN_PRODUCT, PRODUCTS, formatPrice } from '@/lib/products';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Your free PNGs', robots: { index: false } };

// Step 2: deliver the freebie, then make the bundle offer while they're excited.
export default async function FreeThanksPage({ searchParams }: { searchParams: { t?: string } }) {
  const lead = searchParams.t ? await leadByToken(searchParams.t).catch(() => null) : null;
  const files = lead ? await filesFor(['free-3pack']).catch(() => []) : [];
  const bundle = PRODUCTS[MAIN_PRODUCT];

  return (
    <div className="wrap space-y-12 py-10">
      <section className="card text-center">
        <p className="eyebrow">You&apos;re in{lead?.first_name ? `, ${lead.first_name}` : ''}! 🎉</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Your free retro 3-pack is ready</h1>
        <p className="mx-auto mt-3 max-w-xl text-plum/80">
          Download it below. We also sent a copy to your inbox, so check your Promotions tab if you don&apos;t see it.
        </p>
        <div className="mx-auto mt-6 max-w-xl text-left">
          {lead ? (
            <DownloadList files={files} token={lead.token} />
          ) : (
            <p className="text-center text-sm">
              Use the link in your email, or <Link href="/" className="font-bold text-glam underline">sign up again here</Link>.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-3xl border-2 border-plum bg-plum p-6 text-cream shadow-retro sm:p-10">
        <p className="eyebrow text-mustard">Freebie subscribers only</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">Loved those 3? Get all 150+ for {formatPrice(bundle.priceCents)}</h2>
        <p className="mt-3 max-w-2xl text-cream/80">
          The complete Retro Glam Mega Bundle: every design from the same collection, print-ready and organized. That&apos;s
          about 11¢ a design.
        </p>
        <div className="my-6 rounded-2xl bg-cream p-3">
          <PreviewGrid images={PREVIEWS} count={4} />
        </div>
        <Link href="/bundle" className="btn">See everything in the bundle →</Link>
      </section>
    </div>
  );
}
