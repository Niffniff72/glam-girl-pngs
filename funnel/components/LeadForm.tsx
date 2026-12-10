'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function LeadForm({ source = 'landing', cta = 'Send me the free PNGs 💖' }: { source?: string; cta?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          firstName: form.get('firstName'),
          website: form.get('website'),
          source,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      router.push(data.redirect);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="sr-only" htmlFor="firstName">First name</label>
      <input id="firstName" name="firstName" autoComplete="given-name" placeholder="First name" className="input" maxLength={60} />
      <label className="sr-only" htmlFor="email">Email</label>
      <input id="email" name="email" type="email" required autoComplete="email" placeholder="Your best email" className="input" />
      {/* Honeypot: hidden from people, bots fill it in */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <button type="submit" disabled={busy} className="btn w-full">
        {busy ? 'Sending…' : cta}
      </button>
      {error && <p role="alert" className="text-sm font-semibold text-glam-dark">{error}</p>}
      <p className="text-center text-xs text-plum/60">No spam, ever. Unsubscribe in one click.</p>
    </form>
  );
}
