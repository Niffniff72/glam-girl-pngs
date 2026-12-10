import 'server-only';
import { db } from './supabase';
import { isToken, newToken } from './orders';

export type Lead = { id: string; email: string; first_name: string | null; token: string };

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Saves a sign-up. Signing up twice keeps the original private link. */
export async function upsertLead(email: string, firstName: string | null, source: string | null): Promise<Lead> {
  const normalized = email.trim().toLowerCase();
  const { data: existing } = await db()
    .from('leads')
    .select('id, email, first_name, token')
    .eq('email', normalized)
    .maybeSingle<Lead>();
  if (existing) return existing;

  const { data, error } = await db()
    .from('leads')
    .upsert(
      { email: normalized, first_name: firstName, source, token: newToken() },
      { onConflict: 'email', ignoreDuplicates: true },
    )
    .select('id, email, first_name, token')
    .returns<Lead[]>();
  if (error) throw error;
  if (data?.[0]) return data[0];

  // Two sign-ups raced; the other one won.
  const { data: winner } = await db()
    .from('leads')
    .select('id, email, first_name, token')
    .eq('email', normalized)
    .single<Lead>();
  return winner!;
}

export async function leadByToken(token: string) {
  if (!isToken(token)) return null;
  const { data } = await db().from('leads').select('id, email, first_name, token').eq('token', token).maybeSingle<Lead>();
  return data;
}
