import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireEnv } from './env';

// Server-side only. Uses the service role key, so it bypasses row-level security.
// The tables have RLS turned on with no policies, which means the public "anon"
// key can't read orders or leads at all.
let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!client) {
    client = createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export function bucket(): string {
  return process.env.SUPABASE_BUCKET || 'products';
}
