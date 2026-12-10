// ✏️ All the words and pictures on the funnel pages live here, so you can edit
// copy without touching layout code.

export const BRAND = {
  name: 'Glam Girl PNGs',
  mainSite: 'https://glamgirlpngs.com',
  instagram: 'https://instagram.com/digitalgal671',
  /** Shown as the "Help" link. Leave empty to hide it. */
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || '',
};

/**
 * Preview images for the landing and sales pages. Put watermarked, low-res
 * previews in public/previews/ (never the full-resolution files: those only
 * live in the private storage bucket) and list them here.
 * While this is empty, the pages show colorful placeholder tiles.
 */
export const PREVIEWS: { src: string; alt: string }[] = [
  // { src: '/previews/retro-01.png', alt: 'Retro sunset girl with heart sunglasses' },
];

/** The 3 designs in the free pack (shown on the landing page). */
export const FREEBIE_PREVIEWS: { src: string; alt: string }[] = [
  // { src: '/previews/free-01.png', alt: 'Retro disco ball' },
];

/** Real customer quotes only. The section is hidden while this is empty. */
export const TESTIMONIALS: { quote: string; name: string }[] = [];

export const BUNDLE_FEATURES = [
  { emoji: '🎨', title: '150+ retro illustrations', text: 'Groovy girls, sunsets, disco balls, cherries, checkerboards, flowers and more.' },
  { emoji: '🔍', title: '300 DPI, print-ready', text: 'Crisp on tees, tumblers, mugs, stickers and posters. No blurry edges.' },
  { emoji: '🫧', title: 'Transparent PNGs', text: 'Drop them straight into Canva, Cricut Design Space, Procreate or Photoshop.' },
  { emoji: '⚡', title: 'Instant download', text: 'Organized zip files, ready the second you check out. No waiting on email.' },
];

export const USE_CASES = ['Sublimation tumblers', 'DTF & screen-print tees', 'Stickers & decals', 'Mugs & totes', 'Instagram & TikTok posts', 'Party invites & cards'];

export const FAQ = [
  {
    q: 'How do I get my files?',
    a: 'Right after checkout you land on your private download page, and we email you the same link. Files come as zip folders of transparent PNGs.',
  },
  {
    q: 'Can I sell products I make with these?',
    a: 'With the Extended Commercial License (just $5 at checkout) you can sell physical products like tees, tumblers, stickers and mugs. Without it, the designs are for personal use. Reselling or sharing the PNG files themselves is never allowed.',
  },
  {
    q: 'What programs do they work with?',
    a: 'Anything that opens PNG files: Canva, Cricut Design Space, Silhouette Studio, Procreate, Photoshop, Affinity and more.',
  },
  {
    q: 'Will they work on a phone?',
    a: 'Yes. On iPhone, open the zip from the Files app to unzip it. For the best experience with a big bundle, download on a computer.',
  },
  {
    q: 'What if I need help?',
    a: 'Reply to your order email and a real person will help you with downloads or files.',
  },
];
