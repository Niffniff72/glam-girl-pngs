// Weekly Instagram token refresh. Netlify runs this on schedule; it has no public URL.
import { subscribeAccount } from '../../lib/instagram.js';
import { log } from '../../lib/log.js';
import { refreshAccessToken } from '../../lib/token.js';

export default async () => {
  try {
    const { expiresAt, skipped } = await refreshAccessToken();
    log.info(skipped ? 'token.refresh_not_needed' : 'token.refreshed', { expiresAt });
  } catch (err) {
    log.error('token.refresh_failed', err);
  }
  // Keep the Instagram account subscribed to webhooks (harmless if it already is).
  try {
    await subscribeAccount();
    log.info('webhook.account_subscribed');
  } catch (err) {
    log.error('webhook.account_subscribe_failed', err);
  }
  return new Response('ok');
};

export const config = { schedule: '17 14 * * 1' }; // Mondays 14:17 UTC
