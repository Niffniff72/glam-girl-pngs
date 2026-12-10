'use client';

import { useState } from 'react';

type Line = { name: string; price: string; cents: number };

export function CheckoutForm(props: { main: Line; bump: Line & { description: string }; defaultBump: boolean; canceled: boolean }) {
  const [bump, setBump] = useState(props.defaultBump);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const total = props.main.cents + (bump ? props.bump.cents : 0);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const email = new FormData(e.currentTarget).get('email');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, bump }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Checkout is unavailable right now.');
      window.location.href = data.url; // Stripe's secure hosted checkout
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout is unavailable right now.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {props.canceled && (
        <p className="rounded-2xl bg-mustard/40 p-3 text-sm font-semibold">
          No worries, you weren&apos;t charged. Your bundle is still waiting below. 💛
        </p>
      )}

      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-bold">Where should we send your files?</label>
        <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="input" />
      </div>

      <div className="flex items-center justify-between border-b-2 border-dashed border-plum/20 pb-4">
        <span className="font-semibold">{props.main.name}</span>
        <span className="font-bold">{props.main.price}</span>
      </div>

      {/* The order bump */}
      <label
        className={`block cursor-pointer rounded-2xl border-2 border-dashed p-4 transition ${
          bump ? 'border-glam bg-blush/50' : 'border-tangerine bg-mustard/20'
        }`}
      >
        <span className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={bump}
            onChange={(e) => setBump(e.target.checked)}
            className="mt-1 h-6 w-6 shrink-0 accent-glam"
          />
          <span>
            <span className="block font-bold">
              <span className="text-glam">Yes!</span> Add the {props.bump.name} for just {props.bump.price}
            </span>
            <span className="mt-1 block text-sm text-plum/80">{props.bump.description}. One small add-on, and every sale you make is covered.</span>
          </span>
        </span>
      </label>

      <div className="flex items-center justify-between text-xl font-bold">
        <span>Total</span>
        <span>${(total / 100).toFixed(2)}</span>
      </div>

      <button type="submit" disabled={busy} className="btn w-full">
        {busy ? 'Opening secure checkout…' : 'Get instant access →'}
      </button>
      {error && <p role="alert" className="text-sm font-semibold text-glam-dark">{error}</p>}
      <p className="text-center text-xs text-plum/60">🔒 Secure payment by Stripe. Cards, Apple Pay, Google Pay and Link accepted.</p>
    </form>
  );
}
