import 'server-only';

// Brevo is optional. Without BREVO_API_KEY these become no-ops, and buyers still
// get their download page right after paying (plus Stripe's own receipt).

const BREVO = 'https://api.brevo.com/v3';

async function brevo(path: string, body: unknown) {
  const key = process.env.BREVO_API_KEY;
  if (!key) return { skipped: true as const };
  const res = await fetch(`${BREVO}${path}`, {
    method: 'POST',
    headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body),
  });
  // 204 = updated existing contact; 400 "duplicate_parameter" is also fine for contacts.
  if (!res.ok && res.status !== 204) {
    const text = await res.text().catch(() => '');
    if (!text.includes('duplicate_parameter')) {
      throw new Error(`Brevo ${path} failed with ${res.status}`);
    }
  }
  return { skipped: false as const };
}

export async function addLeadToList(email: string, firstName?: string | null, tags: string[] = []) {
  const listId = Number(process.env.BREVO_LIST_ID || 0);
  return brevo('/contacts', {
    email,
    updateEnabled: true,
    attributes: { ...(firstName ? { FIRSTNAME: firstName } : {}), ...(tags.length ? { SOURCE: tags.join(',') } : {}) },
    ...(listId ? { listIds: [listId] } : {}),
  });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export async function sendDownloadEmail(opts: { to: string; downloadUrl: string; productNames: string[] }) {
  const from = process.env.EMAIL_FROM;
  if (!from) return { skipped: true as const };
  const items = opts.productNames.map((n) => `<li>${escapeHtml(n)}</li>`).join('');
  return brevo('/smtp/email', {
    sender: { email: from, name: process.env.EMAIL_FROM_NAME || 'Glam Girl PNGs' },
    to: [{ email: opts.to }],
    subject: 'Your retro PNGs are ready to download 💖',
    htmlContent: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#3A1A3D">
        <h1 style="color:#FF3E9A">Thank you, gorgeous! 💖</h1>
        <p>Your order is confirmed. Here's what you got:</p>
        <ul>${items}</ul>
        <p style="text-align:center;margin:28px 0">
          <a href="${escapeHtml(opts.downloadUrl)}" style="background:#FF3E9A;color:#fff;padding:14px 26px;border-radius:999px;text-decoration:none;font-weight:bold">
            Download my files
          </a>
        </p>
        <p style="font-size:13px;color:#7a5a78">Save this email: the button above is your private download link.
        Please don't share it.</p>
      </div>`,
  });
}

export async function sendFreebieEmail(opts: { to: string; firstName?: string | null; link: string }) {
  const from = process.env.EMAIL_FROM;
  if (!from) return { skipped: true as const };
  const hi = opts.firstName ? `Hey ${escapeHtml(opts.firstName)}!` : 'Hey gorgeous!';
  return brevo('/smtp/email', {
    sender: { email: from, name: process.env.EMAIL_FROM_NAME || 'Glam Girl PNGs' },
    to: [{ email: opts.to }],
    subject: 'Your 3 free retro PNGs 🌈',
    htmlContent: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#3A1A3D">
        <h1 style="color:#FF3E9A">${hi} 💖</h1>
        <p>Your free retro 3-pack is ready. Tap below to download it anytime.</p>
        <p style="text-align:center;margin:28px 0">
          <a href="${escapeHtml(opts.link)}" style="background:#FF3E9A;color:#fff;padding:14px 26px;border-radius:999px;text-decoration:none;font-weight:bold">
            Get my free PNGs
          </a>
        </p>
      </div>`,
  });
}
