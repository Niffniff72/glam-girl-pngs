// Meta webhook endpoint: https://<your-site>/api/instagram/webhook
//
// GET  — Meta's one-time verification handshake (hub.challenge).
// POST — comment + message events. Rejected unless X-Hub-Signature-256 matches
//        an HMAC of the raw body using your Instagram app secret.

import { safeEqual, verifySignature } from '../../lib/crypto.js';
import { processWebhook } from '../../lib/engine.js';
import { env } from '../../lib/env.js';
import { subscribeAccount } from '../../lib/instagram.js';
import { syncRecent } from '../../lib/sync.js';
import { log, redact } from '../../lib/log.js';

export async function GET(request) {
  const params = new URL(request.url).searchParams;

  // One-tap setup: /api/instagram/webhook?connect=<your IG_VERIFY_TOKEN>
  // subscribes your Instagram account so Meta starts sending comments here.
  if (params.has('connect')) {
    if (!safeEqual(params.get('connect') ?? '', env('IG_VERIFY_TOKEN'))) {
      return new Response('Forbidden', { status: 403 });
    }
    try {
      const result = await subscribeAccount();
      log.info('webhook.account_subscribed', { via: result.via, page: result.pageName });
      const pageNote = result.pageName ? ` (Facebook Page "${result.pageName}" connected too)` : '';
      return new Response(`Connected! Your Instagram account will now send comments and DMs to your engine${pageNote}. 🩷`, {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    } catch (err) {
      log.error('webhook.account_subscribe_failed', err);
      return new Response(`Not connected yet. Meta said: ${redact(err.message)}`, {
        status: 502,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
  }

  // "Check now": /api/instagram/webhook?sync=<your IG_VERIFY_TOKEN>
  // Pulls recent DMTEST comments + DM replies while Meta's webhooks are on hold.
  if (params.has('sync')) {
    if (!safeEqual(params.get('sync') ?? '', env('IG_VERIFY_TOKEN'))) {
      return new Response('Forbidden', { status: 403 });
    }
    const text = (body, status = 200) =>
      new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
    try {
      const r = await syncRecent();
      const dmNote = r.messagesError ? ` (couldn't read DMs: ${redact(r.messagesError)})` : '';
      return text(`Checked! 🩷 Found ${r.comments} DMTEST comment(s) and ${r.messages} recent DM(s)${dmNote}. Anything new was answered.`);
    } catch (err) {
      log.error('sync.failed', err);
      return text(`Couldn't check right now. Meta said: ${redact(err.message)}`, 502);
    }
  }

  const mode = params.get('hub.mode');
  const token = params.get('hub.verify_token') ?? '';
  const challenge = params.get('hub.challenge') ?? '';

  if (mode === 'subscribe' && safeEqual(token, env('IG_VERIFY_TOKEN'))) {
    log.info('webhook.verified');
    return new Response(challenge, { status: 200, headers: { 'Content-Type': 'text/plain' } });
  }
  log.warn('webhook.verify_rejected');
  return new Response('Forbidden', { status: 403 });
}

export async function POST(request) {
  const raw = await request.text(); // raw bytes — must be hashed before parsing

  if (!verifySignature(raw, request.headers.get('x-hub-signature-256'), env('IG_APP_SECRET'))) {
    log.warn('webhook.bad_signature');
    return new Response('Invalid signature', { status: 401 });
  }

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response('Bad JSON', { status: 400 });
  }

  log.info('webhook.received', {
    entries: payload?.entry?.length ?? 0,
    fields: [...new Set((payload?.entry ?? []).flatMap((e) => [
      ...(e.changes ?? []).map((c) => c.field),
      ...((e.messaging ?? []).length ? ['messaging'] : []),
    ]))].join(','),
  });

  try {
    await processWebhook(payload);
  } catch (err) {
    log.error('webhook.process_failed', err);
  }
  // Always 200 once the signature is valid — failures are logged, and
  // de-duplication makes Meta's retries harmless anyway.
  return new Response('EVENT_RECEIVED', { status: 200 });
}
