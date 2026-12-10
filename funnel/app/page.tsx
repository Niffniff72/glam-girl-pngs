import Link from 'next/link';
import { LeadForm } from '@/components/LeadForm';
import { PreviewGrid } from '@/components/PreviewGrid';
import { FREEBIE_PREVIEWS, USE_CASES } from '@/lib/content';

// Step 1 of the funnel: the free 3-pack lead magnet.
export default function LandingPage() {
  return (
    <>
      <section className="sunburst border-y-2 border-plum">
        <div className="wrap grid items-center gap-10 py-12 sm:py-16 md:grid-cols-2">
          <div>
            <p className="eyebrow">Free download · No credit card</p>
            <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">
              Grab <span className="text-glam">3 retro PNGs</span> your customers will be obsessed with
            </h1>
            <p className="mt-4 text-lg text-plum/80">
              Groovy, high-resolution illustrations with transparent backgrounds. Ready for tumblers, tees, stickers and
              your feed in seconds.
            </p>
            <ul className="mt-5 space-y-2 font-semibold">
              <li>✅ 300 DPI, print-ready quality</li>
              <li>✅ Works in Canva, Cricut & Procreate</li>
              <li>✅ Instant download, straight to your inbox</li>
            </ul>
          </div>
          <div className="card">
            <h2 className="mb-1 text-2xl">Your free 3-pack 💖</h2>
            <p className="mb-5 text-sm text-plum/70">Tell us where to send it and it&apos;s yours.</p>
            <LeadForm source="landing" />
          </div>
        </div>
      </section>

      <section className="wrap py-14">
        <p className="eyebrow text-center">What&apos;s inside</p>
        <h2 className="mb-8 mt-2 text-center text-3xl">A sneak peek at your freebies</h2>
        <PreviewGrid images={FREEBIE_PREVIEWS} count={3} />
      </section>

      <section className="wrap pb-6">
        <div className="card text-center">
          <h2 className="text-2xl">Perfect for</h2>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {USE_CASES.map((u) => (
              <span key={u} className="rounded-full border-2 border-plum bg-blush px-4 py-1.5 text-sm font-semibold">{u}</span>
            ))}
          </div>
          <p className="mt-6 text-sm text-plum/70">
            Want the whole collection? <Link href="/bundle" className="font-bold text-glam underline">See the 150+ PNG Mega Bundle</Link>
          </p>
        </div>
      </section>
    </>
  );
}
