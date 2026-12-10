import 'server-only';
import { randomBytes } from 'node:crypto';
import type Stripe from 'stripe';
import { db } from './supabase';
import { stripe } from './stripe';
import { sendDownloadEmail } from './email';
import { siteUrl } from './env';
import { PRODUCTS, UPSELL, parseProductIds, type ProductId } from './products';

export type Order = {
  id: string;
  token: string;
  email: string;
  stripe_session_id: string;
  stripe_customer_id: string | null;
  stripe_payment_intent_id: string | null;
  amount_total: number;
  currency: string;
  status: 'paid' | 'refunded';
  created_at: string;
};

export type Entitlement = { product_id: ProductId; source: 'checkout' | 'upsell'; downloads: number };

export const newToken = () => randomBytes(24).toString('base64url');

/** Tokens are 32 url-safe characters; reject anything else before touching the database. */
export const isToken = (t: unknown): t is string => typeof t === 'string' && /^[A-Za-z0-9_-]{32}$/.test(t);

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === 'string' ? v : v?.id ?? null);

/**
 * Turns a paid Checkout Session into an order + entitlements. Called by BOTH the
 * webhook and the success page (whichever gets there first), so it must be
 * idempotent: the unique stripe_session_id means only one call creates the order,
 * and only that call sends the email.
 */
export async function fulfillCheckoutSession(sessionOrId: Stripe.Checkout.Session | string): Promise<Order | null> {
  const session =
    typeof sessionOrId === 'string' ? await stripe().checkout.sessions.retrieve(sessionOrId) : sessionOrId;

  if (session.payment_status !== 'paid') return null; // e.g. a bank transfer still pending
  if (session.metadata?.kind === 'upsell') return fulfillUpsellSession(session);

  const products = parseProductIds(session.metadata?.products);
  if (products.length === 0) throw new Error(`Checkout session ${session.id} has no known products`);
  const email = session.customer_details?.email || session.customer_email;
  if (!email) throw new Error(`Checkout session ${session.id} has no email`);

  const { data: inserted, error } = await db()
    .from('orders')
    .upsert(
      {
        token: newToken(),
        email: email.toLowerCase(),
        stripe_session_id: session.id,
        stripe_customer_id: idOf(session.customer),
        stripe_payment_intent_id: idOf(session.payment_intent),
        amount_total: session.amount_total ?? 0,
        currency: session.currency ?? 'usd',
      },
      { onConflict: 'stripe_session_id', ignoreDuplicates: true },
    )
    .select()
    .returns<Order[]>();
  if (error) throw error;

  const created = inserted?.[0];
  const order = created ?? (await orderBySession(session.id));
  if (!order) throw new Error(`Order for ${session.id} not found after insert`);

  const { error: entErr } = await db()
    .from('entitlements')
    .upsert(
      products.map((product_id) => ({
        order_id: order.id,
        product_id,
        source: 'checkout',
        stripe_payment_intent_id: order.stripe_payment_intent_id,
      })),
      { onConflict: 'order_id,product_id', ignoreDuplicates: true },
    );
  if (entErr) throw entErr;

  if (created) {
    // Never let an email hiccup fail the fulfillment (Stripe would retry the webhook).
    await sendDownloadEmail({
      to: order.email,
      downloadUrl: `${siteUrl()}/download/${order.token}`,
      productNames: products.map((p) => PRODUCTS[p].name),
    }).catch((e) => console.error('download email failed:', e instanceof Error ? e.message : e));
  }
  return order;
}

/** Grants the upsell after a successful off-session charge (or its fallback Checkout). */
export async function grantUpsell(orderId: string, paymentIntentId: string | null) {
  const { error } = await db().from('entitlements').upsert(
    { order_id: orderId, product_id: UPSELL, source: 'upsell', stripe_payment_intent_id: paymentIntentId },
    { onConflict: 'order_id,product_id', ignoreDuplicates: true },
  );
  if (error) throw error;
}

async function fulfillUpsellSession(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.order_id;
  if (!orderId) return null;
  await grantUpsell(orderId, idOf(session.payment_intent));
  return orderById(orderId);
}

/** Refunds: a refunded main payment locks the whole order; a refunded upsell removes just the upsell. */
export async function revokeByPaymentIntent(paymentIntentId: string) {
  const { data: order } = await db()
    .from('orders')
    .update({ status: 'refunded' })
    .eq('stripe_payment_intent_id', paymentIntentId)
    .select('id')
    .maybeSingle();
  if (order) return;
  await db().from('entitlements').delete().eq('stripe_payment_intent_id', paymentIntentId).eq('source', 'upsell');
}

export async function orderBySession(sessionId: string) {
  const { data } = await db().from('orders').select().eq('stripe_session_id', sessionId).maybeSingle<Order>();
  return data;
}

export async function orderById(id: string) {
  const { data } = await db().from('orders').select().eq('id', id).maybeSingle<Order>();
  return data;
}

export async function orderByToken(token: string) {
  if (!isToken(token)) return null;
  const { data } = await db().from('orders').select().eq('token', token).maybeSingle<Order>();
  return data;
}

export async function entitlementsFor(orderId: string): Promise<Entitlement[]> {
  const { data, error } = await db()
    .from('entitlements')
    .select('product_id, source, downloads')
    .eq('order_id', orderId)
    .returns<Entitlement[]>();
  if (error) throw error;
  return data ?? [];
}
