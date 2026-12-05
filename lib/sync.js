// "Check now": read recent comments and DMs straight from Instagram and run
// them through the same engine the webhook uses.
//
// Why: until Meta approves the app (Advanced Access), it doesn't send comment
// webhooks, so nothing reaches the engine. This lets you test (and record the
// App Review video) by opening /api/instagram/webhook?sync=<IG_VERIFY_TOKEN>.
//
// Only test keywords are handled here (DMTEST and GLAMDEMO), so it never doubles
// up on comments ManyChat is still answering. Every event is de-duplicated, so
// running it again, or the real webhook arriving later, sends nothing twice.

import { processWebhook } from './engine.js';
import * as ig from './instagram.js';
import { KEYWORDS, matchKeyword } from './keywords.js';
import { log } from './log.js';

export const SYNC_KEYWORDS = ['DMTEST', 'GLAMDEMO'];
const WINDOW_MS = 24 * 60 * 60 * 1000;

export async function syncRecent({ keywords = KEYWORDS, only = SYNC_KEYWORDS, now = Date.now() } = {}) {
  const allowed = keywords.filter((k) => only.includes(k.keyword.toUpperCase()));
  const since = now - WINDOW_MS;
  const recent = (iso) => !iso || Date.parse(iso) >= since;
  const account = await ig.getAccount();
  const result = { comments: 0, messages: 0, messagesError: null };

  // 1. Comments with a test keyword on your latest posts
  const changes = [];
  for (const media of await ig.listRecentMedia(5)) {
    for (const c of await ig.listComments(media.id)) {
      const from = c.from ?? (c.username ? { username: c.username } : null);
      if (!from?.id || !recent(c.timestamp) || !matchKeyword(c.text, allowed)) continue;
      changes.push({ field: 'comments', value: { id: c.id, text: c.text, from, media: { id: media.id } } });
    }
  }
  if (changes.length) {
    await processWebhook({ object: 'instagram', entry: [{ id: account.id, time: now, changes }] }, { keywords: allowed });
  }
  result.comments = changes.length;

  // 2. DM replies (button taps, emails), oldest first. Best effort.
  try {
    const messaging = (await ig.listRecentMessages())
      .filter((m) => m.from?.id && m.from.id !== account.id && m.message && recent(m.created_time))
      .sort((a, b) => Date.parse(a.created_time) - Date.parse(b.created_time))
      .map((m) => ({ sender: { id: m.from.id }, recipient: { id: account.id }, message: { mid: m.id, text: m.message } }));
    for (const event of messaging) {
      await processWebhook({ object: 'instagram', entry: [{ id: account.id, time: now, messaging: [event] }] }, { keywords: allowed });
    }
    result.messages = messaging.length;
  } catch (err) {
    result.messagesError = err.message;
    log.warn('sync.messages_failed', { error: err.message });
  }

  log.info('sync.done', { comments: result.comments, messages: result.messages });
  return result;
}
