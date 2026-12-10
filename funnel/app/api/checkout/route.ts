import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import { siteUrl } from '@/lib/env';
import { EMAIL_RE } from '@/lib/leads';
import { CURRENCY, PRODUCTS, mainCheckoutItems } from '@/lib/products';

export const runtime = 'nodejs';

// Creates a Stripe Checkout Session for the bundle (+ the license bump if ticked).
// The card is saved for this customer so the upsell can be a true one-click charge.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().slice(0, 254) : '';
  const withBump = body?.bump === true;
  if (email && !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 });
  }

  const items = mainCheckoutItems(withBump);
  const params: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    line_items: items.map((id) => ({
      quantity: 1,
      price_data: {
        currency: CURRENCY,
        unit_amount: PRODUCTS[id].priceCents,
        product_data: { name: PRODUCTS[id].name, description: PRODUCTS[id].description },
      },
    })),
    ...(email ? { customer_email: email } : {}),
    customer_creation: 'always',
    payment_intent_data: {
      setup_future_usage: 'off_session',
      metadata: { kind: 'main', products: items.join(',') },
    },
    metadata: { kind: 'main', products: items.join(',') },
    allow_promotion_codes: true,
    automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'true' },
    // Digital goods: buyers agree that delivery starts right away.
    custom_text: {
      submit: { message: 'Instant digital download. You will get your files right after paying.' },
    },
    success_url: `${siteUrl()}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl()}/checkout?canceled=1${withBump ? '&bump=1' : ''}`,
  };

  try {
    const session = await stripe().checkout.sessions.create(params);
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error('checkout create failed:', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'Checkout is unavailable right now. Please try again.' }, { status: 500 });
  }
}
