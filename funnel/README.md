# Glam Girl PNGs: Sales Funnel

A self-contained Next.js 14 + Tailwind app. It lives in its own folder, so your live site and the Instagram DM engine are untouched.

## The funnel

| Step | Route | What happens |
|---|---|---|
| 1. Lead magnet | `/` | Email opt-in for the free retro 3-pack. Saved to Supabase and added to your Brevo list. |
| 2. Freebie delivery + offer | `/free/thanks?t=…` | Downloads the 3-pack, then pitches the bundle while they're excited. |
| 3. Sales page | `/bundle` | The $17 bundle: problem, previews, features, license, FAQ. |
| 4. Order form + **bump** | `/checkout` | Email plus a "Yes! Add the commercial license for $5" tick box, then Stripe Checkout. |
| 5. **Upsell modal** | `/success?session_id=…` | Payment confirmed. A one-click offer charges the saved card. |
| 6. Downloads | `/download/<token>` | Private page listing every zip the order unlocked. |

### Server routes
- `POST /api/lead`: saves the lead, sends it to Brevo, emails the freebie link (honeypot blocks bots).
- `POST /api/checkout`: builds the Stripe Checkout Session. **Prices come only from `lib/products.ts`**, never from the browser.
- `POST /api/upsell`: one-click off-session charge on the saved card. If the bank asks for 3-D Secure, it falls back to a one-item Stripe Checkout.
- `GET /api/download`: checks the token owns the file, counts it, then redirects to a **2-minute signed link** from a **private** bucket.
- `POST /api/webhooks/stripe`: verifies Stripe's signature, then fulfills orders, grants upsells and revokes access on full refunds.

Fulfillment is **idempotent**: the webhook and the success page can both run it, and a unique Stripe session id means only one order (and one email) is ever created.

## Editing
- **Prices, product names, upsell product:** `lib/products.ts` (also update the names in `scripts/package-products.mjs`).
- **Copy, FAQ, preview images, testimonials:** `lib/content.ts`. Put *watermarked, low-res* previews in `public/previews/`. Real files never go in `public/`.
- **Colors/fonts:** `tailwind.config.ts`.

## Setup (one time)
1. **Supabase**: create a free project. In *SQL Editor*, paste `supabase/schema.sql` and **Run**. This creates the tables and a private `products` bucket.
2. **Stripe**: start in *Test mode*. Copy the secret key. In *Developers → Webhooks*, add the endpoint `https://YOUR-FUNNEL-DOMAIN/api/webhooks/stripe` with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `payment_intent.succeeded` and `charge.refunded`, then copy its signing secret.
3. **Env vars**: copy `.env.example` to `.env.local` (locally) and add the same values in your host's dashboard. Never commit them.
4. **Files**: put the real files in `products/<product-id>/` (see `products/README.md`), then run `npm run package`. Big bundles are split automatically into parts of 45 MB or less, to fit Supabase's 50 MB upload limit.
5. **Test**: `npm install && npm run dev`, then buy with card `4242 4242 4242 4242`. To test the 3-D Secure upsell fallback, use `4000 0027 6000 3184`. For local webhooks, run `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

## Commands
`npm run dev` · `npm run build` · `npm run typecheck` · `npm test` (zip packaging) · `npm run package [-- --dry-run]`

## Things to decide before going live
- **Sales tax:** with Stripe you're the seller and responsible for sales tax. Turn on Stripe Tax and set `STRIPE_AUTOMATIC_TAX=true`, or use Lemon Squeezy (a "merchant of record" that handles tax for a bigger fee).
- **Hosting:** this is a Next.js app, so it can't simply be copied into the current static Netlify site. Deploy it as its own site (for example `shop.glamgirlpngs.com`). Each Netlify build uses credits, so deploy deliberately.
- **License PDF:** write what the $5 commercial license allows, and put it in `products/commercial-license/`.
