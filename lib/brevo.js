// Brevo API v3: add an email to a contact list. Auth via the api-key header.
// Brevo uses lists where Kit used tags. The list ID for each keyword is set in
// lib/keywords.js (Brevo → Contacts → Lists; the ID is the number next to the name).

import { env } from './env.js';

const BASE = 'https://api.brevo.com/v3';

/** Create the contact (or update it if it already exists) and add it to the list. */
export async function addToList(email, { listId }) {
  const body = { email, updateEnabled: true };
  const id = Number(listId);
  if (Number.isInteger(id) && id > 0) body.listIds = [id];

  const res = await fetch(`${BASE}/contacts`, {
    method: 'POST',
    headers: {
      'api-key': env('BREVO_API_KEY'),
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  // 201 = created, 204 = existing contact updated.
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(`Brevo API ${res.status}: ${data.message ?? data.code ?? res.statusText}`);
  }
}
