import 'server-only';
import { bucket, db } from './supabase';
import { PRODUCTS, type ProductId } from './products';

export type ProductFile = { id: string; product_id: ProductId; path: string; label: string; bytes: number };

/** Each purchased product can be downloaded this many times (all its parts count once per click). */
export const MAX_DOWNLOADS_PER_PRODUCT = 25;

/** Signed links expire quickly; the download page makes a fresh one on every click. */
const SIGNED_URL_SECONDS = 120;

export async function filesFor(products: ProductId[]): Promise<ProductFile[]> {
  if (products.length === 0) return [];
  const { data, error } = await db()
    .from('product_files')
    .select('id, product_id, path, label, bytes')
    .in('product_id', products)
    .order('product_id')
    .order('sort')
    .returns<ProductFile[]>();
  if (error) throw error;
  // Keep the order the products were bought in (bundle first, then license, then upsell).
  return (data ?? []).sort((a, b) => products.indexOf(a.product_id) - products.indexOf(b.product_id));
}

export async function fileById(id: string): Promise<ProductFile | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db()
    .from('product_files')
    .select('id, product_id, path, label, bytes')
    .eq('id', id)
    .maybeSingle<ProductFile>();
  return data;
}

export async function signedDownloadUrl(file: ProductFile) {
  const name = file.path.split('/').pop() || `${PRODUCTS[file.product_id].name}.zip`;
  const { data, error } = await db().storage.from(bucket()).createSignedUrl(file.path, SIGNED_URL_SECONDS, {
    download: name,
  });
  if (error || !data) throw error ?? new Error('Could not sign download link');
  return data.signedUrl;
}

export function formatBytes(bytes: number) {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6) return `${Math.round(bytes / 1e6)} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}
