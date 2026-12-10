import type { Metadata } from 'next';
import { DM_Sans, Shrikhand } from 'next/font/google';
import Link from 'next/link';
import './globals.css';
import { BRAND } from '@/lib/content';

const display = Shrikhand({ weight: '400', subsets: ['latin'], variable: '--font-display', display: 'swap' });
const sans = DM_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: `${BRAND.name}: Retro Illustration PNGs`, template: `%s | ${BRAND.name}` },
  description: 'Premium retro illustration PNGs for tees, tumblers, stickers and socials. Grab 3 free.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="flex min-h-screen flex-col">
        <header className="wrap flex items-center justify-between py-5">
          <Link href="/" className="font-display text-2xl text-glam">
            {BRAND.name}
          </Link>
          <Link href="/bundle" className="text-sm font-bold underline decoration-glam decoration-2 underline-offset-4">
            The Mega Bundle
          </Link>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="mt-20 border-t-2 border-plum/10 py-10 text-center text-sm text-plum/60">
          <div className="wrap space-y-2">
            <p>© {new Date().getFullYear()} {BRAND.name}. All designs are original artwork.</p>
            <p className="space-x-4">
              <a href={`${BRAND.mainSite}/terms.html`}>Terms</a>
              <a href={`${BRAND.mainSite}/privacy.html`}>Privacy</a>
              <a href={`${BRAND.mainSite}/refund.html`}>Refunds</a>
              {BRAND.supportEmail && <a href={`mailto:${BRAND.supportEmail}`}>Help</a>}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
