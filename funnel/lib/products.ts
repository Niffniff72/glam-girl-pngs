// The single source of truth for what is sold and for how much.
// Prices are in cents and are ONLY read on the server: the browser sends product
// ids, never amounts, so nobody can change a price in their dev tools.

export type ProductId = 'free-3pack' | 'retro-bundle' | 'commercial-license' | 'retro-addon';

export type Product = {
  id: ProductId;
  name: string;
  /** Shown on the Stripe receipt and checkout page */
  description: string;
  priceCents: number;
  /** Original price, for the "was $X" strike-through. Only set one you have really charged. */
  compareAtCents?: number;
};

export const CURRENCY = 'usd';

export const PRODUCTS: Record<ProductId, Product> = {
  'free-3pack': {
    id: 'free-3pack',
    name: 'Free Retro 3-Pack',
    description: '3 retro illustration PNGs, free for personal use',
    priceCents: 0,
  },
  'retro-bundle': {
    id: 'retro-bundle',
    name: 'Retro Glam Mega Bundle',
    description: '150+ high-resolution retro illustration PNGs (300 DPI, transparent backgrounds)',
    priceCents: 1700,
  },
  'commercial-license': {
    id: 'commercial-license',
    name: 'Extended Commercial License',
    description: 'Sell physical products (tees, tumblers, stickers, mugs) made with the bundle designs',
    priceCents: 500,
  },
  // ✏️ The upsell offered right after purchase. Rename/reprice it to match the
  // product you actually put in products/retro-addon/.
  'retro-addon': {
    id: 'retro-addon',
    name: 'Retro Backgrounds & Patterns Add-On',
    description: 'Matching retro backgrounds, frames and seamless patterns for the bundle',
    priceCents: 1200,
  },
};

/** What the main checkout is allowed to contain. */
export const MAIN_PRODUCT: ProductId = 'retro-bundle';
export const ORDER_BUMP: ProductId = 'commercial-license';
export const UPSELL: ProductId = 'retro-addon';

/** How long after paying the one-click upsell stays available. */
export const UPSELL_WINDOW_MINUTES = 30;

export function formatPrice(cents: number) {
  if (cents === 0) return 'FREE';
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

/** Builds the list of products for the main checkout from the form's bump checkbox. */
export function mainCheckoutItems(withBump: boolean): ProductId[] {
  return withBump ? [MAIN_PRODUCT, ORDER_BUMP] : [MAIN_PRODUCT];
}

/** Parses product ids stored in Stripe metadata, dropping anything unknown. */
export function parseProductIds(value: string | null | undefined): ProductId[] {
  if (!value) return [];
  return value
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is ProductId => s in PRODUCTS && PRODUCTS[s as ProductId].priceCents > 0);
}

export function totalCents(ids: ProductId[]) {
  return ids.reduce((sum, id) => sum + PRODUCTS[id].priceCents, 0);
}
