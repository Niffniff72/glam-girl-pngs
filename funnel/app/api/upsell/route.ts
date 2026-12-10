import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import { siteUrl } from '@/lib/env';
import { entitlementsFor, grantUpsell, orderByToken } from '@/lib/orders';
import { CURRENCY, PRODUCTS, UPSELL, UPSELL_WINDOW_MINUTES } from '@/lib/products';

export const runtime = 'nodejs';

// One-click upsell: charges the card saved during checkout, no re-entering details.
// If the bank wants extra verification (3-D Secure), it falls back to a one-item
// Stripe Checkout so the buyer can confirm there.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const order = await orderByToken(body?.token);
  if (!order || order.status !== 'paid') {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }
  const ageMinutes = (Date.now() - new Date(order.created_at).getTime()) / 60000;
  if (ageMinutes > UPSELL_WINDOW_MINUTES) {
    return NextResponse.json({ error: 'This offer has expired.' }, { status: 410 });
  }
  const owned = await entitlementsFor(order.id);
  if (owned.some((e) => e.product_id === UPSELL)) {
    return NextResponse.json({ ok: true, alreadyOwned: true });
  }

  const product = PRODUCTS[UPSELL];
  const metadata = { kind: 'upsell', order_id: order.id, products: UPSELL };

  try {
    if (!order.stripe_payment_intent_id || !order.stripe_customer_id) throw new FallbackToCheckout();
    const original = await stripe().paymentIntents.retrieve(order.stripe_payment_intent_id);
    const paymentMethod = typeof original.payment_method === 'string' ? original.payment_method : original.payment_method?.id;
    if (!paymentMethod) throw new FallbackToCheckout();

    const intent = await stripe().paymentIntents.create(
      {
        amount: product.priceCents,
        currency: CURRENCY,
        customer: order.stripe_customer_id,
        payment_method: paymentMethod,
        off_session: true,
        confirm: true,
        description: product.name,
        receipt_email: order.email,
        metadata,
      },
      { idempotencyKey: `upsell-${order.id}` },
    );
    if (intent.status !== 'succeeded') throw new FallbackToCheckout();

    await grantUpsell(order.id, intent.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const needsCheckout =
      e instanceof FallbackToCheckout ||
      (e instanceof Stripe.errors.StripeCardError && e.code === 'authentication_required');
    if (!needsCheckout) {
      const message = e instanceof Stripe.errors.StripeCardError ? e.message : 'We could not add this right now.';
      console.error('upsell charge failed:', e instanceof Error ? e.message : e);
      return NextResponse.json({ error: message }, { status: 402 });
    }
    try {
      const session = await stripe().checkout.sessions.create({
        mode: 'payment',
        ...(order.stripe_customer_id ? { customer: order.stripe_customer_id } : { customer_email: order.email }),
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: CURRENCY,
              unit_amount: product.priceCents,
              product_data: { name: product.name, description: product.description },
            },
          },
        ],
        metadata,
        payment_intent_data: { metadata },
        success_url: `${siteUrl()}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteUrl()}/download/${order.token}`,
      });
      return NextResponse.json({ url: session.url });
    } catch (err) {
      console.error('upsell checkout failed:', err instanceof Error ? err.message : err);
      return NextResponse.json({ error: 'We could not add this right now.' }, { status: 500 });
    }
  }
}

class FallbackToCheckout extends Error {}
