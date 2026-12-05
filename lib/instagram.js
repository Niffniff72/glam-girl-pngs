// Thin client for Meta's Instagram API.
//
// Works with both token types Meta hands out:
//   - "IGAA…" tokens (older Instagram Login apps)    → graph.instagram.com
//   - "EAA…"  tokens (Unified login / system users)  → graph.facebook.com
// The host is picked from the token automatically (override with IG_GRAPH_HOST).
// The token travels in the Authorization header, never in a logged URL.

import { env, graphVersion } from './env.js';
import { registerSecret } from './log.js';
import { getAccessToken } from './token.js';

/** Which Graph host a token belongs to. */
export function graphHostFor(token) {
  const override = env('IG_GRAPH_HOST', { optional: true });
  if (override) return override.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  return String(token).startsWith('IG') ? 'graph.instagram.com' : 'graph.facebook.com';
}

export class GraphError extends Error {
  constructor(status, err) {
    super(`Instagram API ${status}: ${err?.message ?? 'unknown error'}`);
    this.status = status;
    this.code = err?.code;
    this.subcode = err?.error_subcode;
  }
}

async function graph(path, { method = 'GET', query, body, token: tokenOverride } = {}) {
  if (tokenOverride) registerSecret(tokenOverride);
  const token = tokenOverride ?? (await getAccessToken());
  const url = new URL(`https://${graphHostFor(token)}/${graphVersion()}/${path}`);
  for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v);

  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new GraphError(res.status, data.error);
  return data;
}

// ---- Account --------------------------------------------------------------

let account = null;

/** Your professional account's ID + username (cached per function instance). */
export async function getAccount() {
  if (account) return account;
  const envId = env('IG_USER_ID', { optional: true });
  const envName = env('IG_USERNAME', { optional: true });
  if (envId && envName) return (account = { id: envId, username: envName });

  if (envId) {
    // Unified login / system-user tokens: /me is the system user, not Instagram,
    // so look the Instagram account up by its ID instead.
    const ig = await graph(envId, { query: { fields: 'username' } });
    return (account = { id: envId, username: envName ?? ig.username });
  }
  const me = await graph('me', { query: { fields: 'user_id,username' } });
  if (!me.user_id) {
    throw new Error('Set IG_USER_ID to your Instagram account ID (needed for this token type)');
  }
  return (account = { id: String(me.user_id), username: envName ?? me.username });
}

/**
 * Ask Meta to send this Instagram account's comments/DMs to the app's webhook.
 * Meta only delivers events for accounts that are subscribed like this.
 *
 * Instagram Login tokens ("IGAA…"): subscribe the Instagram account itself.
 * Facebook Login tokens ("EAA…"): Meta only delivers Instagram webhooks once the
 * Facebook Page linked to the Instagram account is subscribed too (with that
 * Page's own token), so do both.
 */
export const WEBHOOK_FIELDS = 'comments,messages,messaging_postbacks';
const PAGE_FIELD_CHOICES = ['feed', 'name']; // any one Page field turns delivery on

export async function subscribeAccount() {
  const token = await getAccessToken();
  const { id } = await getAccount();

  if (graphHostFor(token) === 'graph.instagram.com') {
    await graph(`${id}/subscribed_apps`, { method: 'POST', query: { subscribed_fields: WEBHOOK_FIELDS } });
    return { accountId: id, via: 'instagram' };
  }

  // Older behaviour, harmless if Meta ignores it for this token type.
  await graph(`${id}/subscribed_apps`, { method: 'POST', query: { subscribed_fields: WEBHOOK_FIELDS } }).catch(() => {});

  const page = await findLinkedPage(id);
  let lastErr;
  for (const field of PAGE_FIELD_CHOICES) {
    try {
      await graph(`${page.id}/subscribed_apps`, {
        method: 'POST',
        query: { subscribed_fields: field },
        token: page.access_token,
      });
      return { accountId: id, via: 'page', pageName: page.name };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

/** The Facebook Page connected to this Instagram account, with its Page token. */
export async function findLinkedPage(igId) {
  const res = await graph('me/accounts', {
    query: { fields: 'id,name,access_token,instagram_business_account', limit: '100' },
  });
  const pages = res.data ?? [];
  const page = pages.find((p) => p.instagram_business_account?.id === String(igId));
  if (!page?.access_token) {
    throw new Error(
      pages.length
        ? `none of your ${pages.length} Facebook Page(s) is linked to this Instagram account`
        : 'no Facebook Pages came back for this token (it needs pages_show_list and access to your Page)',
    );
  }
  registerSecret(page.access_token);
  return page;
}

export function _resetAccountCache() {
  account = null;
}

// ---- Message builders -----------------------------------------------------

export const textMessage = (text) => ({ text });

export const buttonMessage = (text, buttons) => ({
  attachment: {
    type: 'template',
    payload: { template_type: 'button', text: text.slice(0, 640), buttons },
  },
});

export const postbackButton = (title, payload) => ({ type: 'postback', title: title.slice(0, 20), payload });
export const urlButton = (title, url) => ({ type: 'web_url', title: title.slice(0, 20), url });

// ---- Sends ----------------------------------------------------------------

/** Private reply: the one DM Instagram lets you send in response to a comment. */
export async function sendPrivateReply(commentId, message) {
  const { id } = await getAccount();
  return graph(`${id}/messages`, { method: 'POST', body: { recipient: { comment_id: commentId }, message } });
}

/** Normal DM to someone who's in an open conversation with you. */
export async function sendMessage(igsid, message) {
  const { id } = await getAccount();
  return graph(`${id}/messages`, { method: 'POST', body: { recipient: { id: igsid }, message } });
}

/** Public reply under their comment. */
export async function replyToComment(commentId, text) {
  return graph(`${commentId}/replies`, { method: 'POST', body: { message: text } });
}

/** Does this person follow you? Uses the User Profile API. */
export async function isFollower(igsid) {
  const profile = await graph(igsid, { query: { fields: 'username,is_user_follow_business' } });
  return { follows: profile.is_user_follow_business === true, username: profile.username };
}

// ---- Reading (used by the "Check now" sync while webhooks are on hold) ----

/** Your most recent posts/Reels. */
export async function listRecentMedia(limit = 5) {
  const { id } = await getAccount();
  const res = await graph(`${id}/media`, { query: { fields: 'id,timestamp', limit: String(limit) } });
  return res.data ?? [];
}

/** Recent comments on one post, with who wrote them. */
export async function listComments(mediaId, limit = 50) {
  const res = await graph(`${mediaId}/comments`, {
    query: { fields: 'id,text,timestamp,from,username', limit: String(limit) },
  });
  return res.data ?? [];
}

/** Recent Instagram DM threads (read through the linked Facebook Page). */
export async function listRecentMessages({ threads = 10, perThread = 5 } = {}) {
  const { id } = await getAccount();
  const query = {
    platform: 'instagram',
    fields: `messages.limit(${perThread}){id,message,from,created_time}`,
    limit: String(threads),
  };
  let res;
  try {
    // Works with Instagram-login tokens and many Facebook-login tokens.
    res = await graph(`${id}/conversations`, { query });
  } catch (igErr) {
    // Otherwise read the inbox through the linked Facebook Page.
    let page;
    try {
      page = await findLinkedPage(id);
    } catch {
      throw igErr;
    }
    res = await graph(`${page.id}/conversations`, { query, token: page.access_token });
  }
  return (res.data ?? []).flatMap((c) => c.messages?.data ?? []);
}
