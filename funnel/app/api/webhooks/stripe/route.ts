import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import { requireEnv } from '@/lib/env';
import { fulfillCheckoutSession, grantUpsell, revokeByPaymentIntent } from '@/lib/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Stripe -> Dashboard -> Developers -> Webhooks -> Add endpoint:
//   URL:    https://YOUR-DOMAIN/api/webhooks/stripe
//   Events: checkout.session.completed, checkout.session.async_payment_succeeded,
//           payment_intent.succeeded, charge.refunded
export async function POST(req: Request) {
  const signature = req.headers.get('stripe-signature');
  if (!signature) return new NextResponse('Missing signature', { status: 400 });

  // The signature is computed over the exact raw bytes, so read text, not JSON.
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(raw, signature, requireEnv('STRIPE_WEBHOOK_SECRET'));
  } catch {
    return new NextResponse('Invalid signature', { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        await fulfillCheckoutSession(event.data.object);
        break;

      case 'payment_intent.succeeded': {
        // The one-click upsell charge. (Checkout payments are handled above.)
        const intent = event.data.object;
        if (intent.metadata?.kind === 'upsell' && intent.metadata.order_id) {
          await grantUpsell(intent.metadata.order_id, intent.id);
        }
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object;
        const pi = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id;
        if (pi && charge.refunded) await revokeByPaymentIntent(pi); // fully refunded only
        break;
      }
    }
  } catch (e) {
    // A 500 makes Stripe retry later, which is what we want for a temporary DB error.
    console.error(`webhook ${event.type} failed:`, e instanceof Error ? e.message : e);
    return new NextResponse('Webhook handler failed', { status: 500 });
  }
  return NextResponse.json({ received: true });
}
