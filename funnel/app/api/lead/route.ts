import { NextResponse } from 'next/server';
import { EMAIL_RE, upsertLead } from '@/lib/leads';
import { addLeadToList, sendFreebieEmail } from '@/lib/email';
import { siteUrl } from '@/lib/env';

export const runtime = 'nodejs';

// Free 3-pack opt-in: save the lead, add them to Brevo, send them to the thank-you page.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().slice(0, 254) : '';
  const firstName = typeof body?.firstName === 'string' ? body.firstName.trim().slice(0, 60) || null : null;
  const source = typeof body?.source === 'string' ? body.source.slice(0, 60) : null;

  // Honeypot: real people never fill the hidden "website" field. Pretend it worked.
  if (body?.website) return NextResponse.json({ redirect: '/free/thanks' });
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 });

  try {
    const lead = await upsertLead(email, firstName, source);
    await addLeadToList(lead.email, firstName, ['free-3pack', ...(source ? [source] : [])]).catch((e) =>
      console.error('brevo add contact failed:', e instanceof Error ? e.message : e),
    );
    const path = `/free/thanks?t=${lead.token}`;
    await sendFreebieEmail({ to: lead.email, firstName, link: `${siteUrl()}${path}` }).catch((e) =>
      console.error('freebie email failed:', e instanceof Error ? e.message : e),
    );
    return NextResponse.json({ redirect: path });
  } catch (e) {
    console.error('lead signup failed:', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
