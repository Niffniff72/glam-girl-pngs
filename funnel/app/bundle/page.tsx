import type { Metadata } from 'next';
import Link from 'next/link';
import { Faq } from '@/components/Faq';
import { PreviewGrid } from '@/components/PreviewGrid';
import { BUNDLE_FEATURES, PREVIEWS, TESTIMONIALS, USE_CASES } from '@/lib/content';
import { MAIN_PRODUCT, ORDER_BUMP, PRODUCTS, formatPrice } from '@/lib/products';

export const metadata: Metadata = {
  title: 'Retro Glam Mega Bundle: 150+ PNGs',
  description: '150+ print-ready retro illustration PNGs with transparent backgrounds. Instant download.',
};

// Step 3: the sales page for the $17 bundle.
export default function BundlePage() {
  const bundle = PRODUCTS[MAIN_PRODUCT];
  const license = PRODUCTS[ORDER_BUMP];
  const price = formatPrice(bundle.priceCents);
  const Cta = ({ className = '' }: { className?: string }) => (
    <Link href="/checkout" className={`btn ${className}`}>
      Get all 150+ PNGs for {price} →
    </Link>
  );

  return (
    <>
      <section className="sunburst border-y-2 border-plum">
        <div className="wrap py-14 text-center sm:py-20">
          <p className="eyebrow">The Retro Glam Mega Bundle</p>
          <h1 className="mx-auto mt-3 max-w-3xl text-4xl leading-tight sm:text-6xl">
            150+ retro PNGs that make your products <span className="text-glam">sell themselves</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-plum/80">
            Stop spending hours hunting for designs. Get a whole collection of groovy, print-ready illustrations that look
            amazing on everything, for less than the price of lunch.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3">
            <Cta />
            <p className="text-sm text-plum/70">
              {bundle.compareAtCents && <s className="mr-2">{formatPrice(bundle.compareAtCents)}</s>}
              One-time payment · Instant download · About 11¢ per design
            </p>
          </div>
        </div>
      </section>

      <section className="wrap py-14">
        <PreviewGrid images={PREVIEWS} count={8} />
      </section>

      <section className="wrap grid gap-6 pb-14 sm:grid-cols-2">
        <div className="card">
          <h2 className="text-2xl">Sound familiar? 😩</h2>
          <ul className="mt-4 space-y-3 text-plum/80">
            <li>❌ Scrolling for hours and still finding nothing that fits your style</li>
            <li>❌ Paying $5 a design and watching your margins disappear</li>
            <li>❌ Blurry downloads that look awful once they&apos;re printed</li>
          </ul>
        </div>
        <div className="card bg-blush">
          <h2 className="text-2xl">Now imagine… 💖</h2>
          <ul className="mt-4 space-y-3">
            <li>✅ A whole matching collection ready the moment you need it</li>
            <li>✅ New products listed in minutes, not days</li>
            <li>✅ Crisp, vibrant prints every single time</li>
          </ul>
        </div>
      </section>

      <section className="wrap pb-14">
        <p className="eyebrow text-center">Everything you get</p>
        <h2 className="mb-8 mt-2 text-center text-3xl sm:text-4xl">What&apos;s inside the bundle</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {BUNDLE_FEATURES.map((f) => (
            <div key={f.title} className="card">
              <p className="text-3xl">{f.emoji}</p>
              <h3 className="mt-2 font-sans text-xl font-bold">{f.title}</h3>
              <p className="mt-1 text-plum/80">{f.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {USE_CASES.map((u) => (
            <span key={u} className="rounded-full border-2 border-plum bg-white px-4 py-1.5 text-sm font-semibold">{u}</span>
          ))}
        </div>
      </section>

      {TESTIMONIALS.length > 0 && (
        <section className="wrap pb-14">
          <h2 className="mb-8 text-center text-3xl">Creators love it</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="card">
                <blockquote>“{t.quote}”</blockquote>
                <figcaption className="mt-3 font-bold text-glam">{t.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="wrap pb-14">
        <div className="card grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-2xl">Personal use</h2>
            <p className="mt-1 font-bold">Included</p>
            <p className="mt-2 text-plum/80">Gifts, your own tumblers and tees, crafts, social posts and party decor.</p>
          </div>
          <div className="rounded-2xl border-2 border-dashed border-glam bg-blush/40 p-4">
            <h2 className="text-2xl">Selling products?</h2>
            <p className="mt-1 font-bold text-glam">+{formatPrice(license.priceCents)} at checkout</p>
            <p className="mt-2 text-plum/80">
              {license.name}: {license.description}. Add it with one tick on the next page.
            </p>
          </div>
        </div>
      </section>

      <section className="wrap pb-14 text-center">
        <div className="rounded-3xl border-2 border-plum bg-plum p-8 text-cream shadow-retro sm:p-12">
          <h2 className="text-3xl sm:text-4xl">Get the whole collection today</h2>
          <p className="mx-auto mt-3 max-w-xl text-cream/80">
            150+ retro PNGs, instant download, yours to keep forever. All for {price}.
          </p>
          <div className="mt-6">
            <Cta />
          </div>
        </div>
      </section>

      <section className="wrap max-w-3xl pb-6">
        <h2 className="mb-6 text-center text-3xl">Questions?</h2>
        <Faq />
      </section>
    </>
  );
}
