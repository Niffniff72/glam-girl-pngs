import type { Metadata } from 'next';
import { CheckoutForm } from '@/components/CheckoutForm';
import { MAIN_PRODUCT, ORDER_BUMP, PRODUCTS, formatPrice } from '@/lib/products';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };

// Step 4: order form with the license bump, then off to Stripe's hosted checkout.
export default function CheckoutPage({ searchParams }: { searchParams: { canceled?: string; bump?: string } }) {
  const main = PRODUCTS[MAIN_PRODUCT];
  const bump = PRODUCTS[ORDER_BUMP];
  return (
    <div className="wrap max-w-xl py-10">
      <div className="mb-6 text-center">
        <p className="eyebrow">Almost yours</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Complete your order</h1>
      </div>
      <div className="card">
        <CheckoutForm
          main={{ name: main.name, price: formatPrice(main.priceCents), cents: main.priceCents }}
          bump={{ name: bump.name, price: formatPrice(bump.priceCents), cents: bump.priceCents, description: bump.description }}
          defaultBump={searchParams.bump === '1'}
          canceled={searchParams.canceled === '1'}
        />
      </div>
      <ul className="mt-6 grid gap-2 text-center text-sm text-plum/70 sm:grid-cols-3">
        <li>⚡ Instant download</li>
        <li>🔒 Secure Stripe checkout</li>
        <li>💖 Real human support</li>
      </ul>
    </div>
  );
}
