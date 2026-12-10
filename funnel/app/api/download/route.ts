import { NextResponse } from 'next/server';
import { fileById, MAX_DOWNLOADS_PER_PRODUCT, signedDownloadUrl } from '@/lib/downloads';
import { entitlementsFor, orderByToken } from '@/lib/orders';
import { leadByToken } from '@/lib/leads';
import { db } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/download?token=<order or lead token>&file=<product_files.id>
// Checks the token owns that product, then redirects to a 2-minute signed link.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get('token') ?? '';
  const file = await fileById(url.searchParams.get('file') ?? '');
  if (!file) return deny('That file was not found.');

  const order = await orderByToken(token);
  if (order) {
    if (order.status !== 'paid') return deny('This order was refunded, so its downloads are closed.');
    const ent = (await entitlementsFor(order.id)).find((e) => e.product_id === file.product_id);
    if (!ent) return deny('This file is not part of your order.');
    if (ent.downloads >= MAX_DOWNLOADS_PER_PRODUCT) {
      return deny('Download limit reached. Reply to your receipt email and we will help.');
    }
    // Count one download per product per click of its first part.
    if (file.path.includes('part-1-of-') || !file.path.includes('-part-')) {
      await db().rpc('increment_download', { p_order: order.id, p_product: file.product_id });
    }
    return NextResponse.redirect(await signedDownloadUrl(file), 303);
  }

  // Freebie: a lead token only unlocks the free 3-pack.
  const lead = await leadByToken(token);
  if (lead && file.product_id === 'free-3pack') {
    return NextResponse.redirect(await signedDownloadUrl(file), 303);
  }
  return deny('This download link is not valid.');
}

function deny(message: string) {
  return new NextResponse(message, { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
