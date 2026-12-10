'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

type Props = { token: string; name: string; description: string; price: string; minutesLeft: number };

// Shown on the success page right after payment. "Yes" charges the card already on
// file (no re-entering details). "No thanks" goes straight to the downloads.
export function UpsellModal({ token, name, description, price, minutesLeft }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const toDownloads = (added = false) => router.push(`/download/${token}${added ? '?added=1' : ''}`);

  async function accept() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/upsell', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url; // bank asked for verification: confirm on Stripe
        return;
      }
      if (!res.ok) throw new Error(data.error || 'We could not add this right now.');
      toDownloads(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not add this right now.');
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        toDownloads();
      }}
      className="w-[calc(100%-2rem)] max-w-lg rounded-3xl border-2 border-plum bg-cream p-0 text-plum shadow-retro backdrop:bg-plum/60"
    >
      <div className="sunburst rounded-t-3xl px-6 pb-6 pt-8 text-center">
        <p className="eyebrow">Wait! Your order isn&apos;t quite complete…</p>
        <h2 className="mt-2 text-3xl text-glam">One-time offer</h2>
      </div>
      <div className="space-y-4 p-6 text-center">
        <p className="text-xl font-bold">{name}</p>
        <p className="text-plum/80">{description}. Made to match your bundle perfectly.</p>
        <p className="text-sm">
          Add it now for <span className="text-2xl font-bold text-glam">{price}</span>. One click, using the card you just
          used. This price won&apos;t come back.
        </p>
        <button onClick={accept} disabled={busy} className="btn w-full">
          {busy ? 'Adding…' : `Yes, add it for ${price}!`}
        </button>
        {error && <p role="alert" className="text-sm font-semibold text-glam-dark">{error}</p>}
        <button onClick={() => toDownloads()} disabled={busy} className="btn-ghost">
          No thanks, take me to my downloads
        </button>
        <p className="text-xs text-plum/50">Offer available for about {Math.max(1, Math.round(minutesLeft))} more minutes.</p>
      </div>
    </dialog>
  );
}
