import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';

process.env.IG_APP_SECRET = 'unit-test-app-secret-123';
process.env.BREVO_API_KEY = 'unit-test-brevo-key-456';

const { verifySignature, encryptToken, decryptToken, shortCode } = await import('../lib/crypto.js');
const { matchKeyword, fill } = await import('../lib/keywords.js');
const { redact, registerSecret } = await import('../lib/log.js');

test('signature: accepts a correct X-Hub-Signature-256, rejects anything else', () => {
  const body = '{"object":"instagram","entry":[]}';
  const sig = 'sha256=' + createHmac('sha256', 'secret').update(body).digest('hex');
  assert.equal(verifySignature(body, sig, 'secret'), true);
  assert.equal(verifySignature(body + ' ', sig, 'secret'), false);
  assert.equal(verifySignature(body, sig, 'wrong'), false);
  assert.equal(verifySignature(body, null, 'secret'), false);
  assert.equal(verifySignature(body, sig.replace('sha256=', 'sha1='), 'secret'), false);
});

test('keywords: whole-word, case-insensitive, emoji/punctuation tolerant', () => {
  const kws = [{ keyword: 'GLAM' }, { keyword: 'CATMOM' }];
  assert.equal(matchKeyword('glam', kws)?.keyword, 'GLAM');
  assert.equal(matchKeyword('GLAM!!! 🙏', kws)?.keyword, 'GLAM');
  assert.equal(matchKeyword('omg I need this. Glam please', kws)?.keyword, 'GLAM');
  assert.equal(matchKeyword('🩷catmom🩷', kws)?.keyword, 'CATMOM');
  assert.equal(matchKeyword('so glamorous', kws), null);
  assert.equal(matchKeyword('', kws), null);
});

test('fill: substitutes known placeholders and leaves unknown ones', () => {
  assert.equal(fill('Hi {name} from @{handle} {x}', { name: 'cards', handle: 'me' }), 'Hi cards from @me {x}');
});

test('token encryption round-trips and fails with the wrong secret', () => {
  const blob = encryptToken('IGAAtoken', 's1');
  assert.ok(!blob.includes('IGAAtoken'));
  assert.equal(decryptToken(blob, 's1'), 'IGAAtoken');
  assert.throws(() => decryptToken(blob, 's2'));
});

test('short codes look right', () => {
  const c = shortCode();
  assert.match(c, /^[A-Za-z0-9]{7}$/);
});

test('logger redacts env secrets, registered tokens, and access_token params', () => {
  registerSecret('IGAAruntimeToken999');
  const out = redact(
    'key=unit-test-brevo-key-456 tok=IGAAruntimeToken999 url=https://x/?access_token=abc123&y=1 s=unit-test-app-secret-123',
  );
  assert.ok(!out.includes('unit-test-brevo-key-456'));
  assert.ok(!out.includes('IGAAruntimeToken999'));
  assert.ok(!out.includes('abc123'));
  assert.ok(!out.includes('unit-test-app-secret-123'));
});

test('connect: subscribes the account only with the verify token', async () => {
  process.env.IG_VERIFY_TOKEN = 'verify-unit-123';
  process.env.IG_ACCESS_TOKEN = 'IGAAunitTOKEN12345';
  process.env.IG_USER_ID = '1784000';
  process.env.IG_USERNAME = 'me';
  const calls = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (u, init = {}) => {
    calls.push({ url: String(u), method: init.method ?? 'GET' });
    return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
  };
  try {
    const { GET } = await import('../api/instagram/webhook.js');
    const bad = await GET(new Request('https://s/api/instagram/webhook?connect=nope'));
    assert.equal(bad.status, 403);
    assert.equal(calls.length, 0);
    const ok = await GET(new Request('https://s/api/instagram/webhook?connect=verify-unit-123'));
    assert.equal(ok.status, 200);
    const post = calls.find((c) => c.method === 'POST');
    assert.match(post.url, /graph\.instagram\.com\/v[\d.]+\/1784000\/subscribed_apps\?subscribed_fields=comments%2Cmessages%2Cmessaging_postbacks/);
  } finally {
    globalThis.fetch = real;
  }
});

test('connect (Facebook Login token): also subscribes the linked Facebook Page with its Page token', async () => {
  process.env.IG_VERIFY_TOKEN = 'verify-unit-123';
  process.env.IG_ACCESS_TOKEN = 'EAAunitUSERTOKEN777';
  process.env.IG_USER_ID = '1784000';
  process.env.IG_USERNAME = 'me';
  const { _resetAccountCache } = await import('../lib/instagram.js');
  const { _resetTokenCache } = await import('../lib/token.js');
  _resetAccountCache();
  _resetTokenCache();
  const calls = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (u, init = {}) => {
    const url = String(u);
    calls.push({ url, method: init.method ?? 'GET', auth: init.headers?.Authorization });
    if (url.includes('/me/accounts')) {
      return new Response(JSON.stringify({ data: [
        { id: '111', name: 'Other Page', access_token: 'PAGEOTHER', instagram_business_account: { id: '999' } },
        { id: '222', name: 'Glam Page', access_token: 'PAGETOKEN222', instagram_business_account: { id: '1784000' } },
      ] }), { status: 200 });
    }
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  };
  try {
    const { GET } = await import('../api/instagram/webhook.js');
    const ok = await GET(new Request('https://s/api/instagram/webhook?connect=verify-unit-123'));
    assert.equal(ok.status, 200);
    assert.match(await ok.text(), /Glam Page/);
    const pagePost = calls.find((c) => c.method === 'POST' && c.url.includes('/222/subscribed_apps'));
    assert.ok(pagePost, 'page subscription POST made');
    assert.match(pagePost.url, /graph\.facebook\.com/);
    assert.equal(pagePost.auth, 'Bearer PAGETOKEN222');
  } finally {
    globalThis.fetch = real;
  }
});
