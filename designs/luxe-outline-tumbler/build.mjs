// "Glam Girl" luxe outline 20oz skinny tumbler wrap — 3 colorways.
// Usage: node designs/luxe-outline-tumbler/build.mjs <fontsDir> [outDir]
// Renders 2790x2460 PNGs (9.3" x 8.2" at 300 DPI, straight 20oz skinny wrap).
import { readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const FONTS = process.argv[2];
const OUT = process.argv[3] || new URL('../../assets/products/luxe-outline-tumbler/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const font = (pkg, file) =>
  readFileSync(`${FONTS}/node_modules/@fontsource/${pkg}/files/${file}`).toString('base64');
const FACES = `
@font-face{font-family:Script;src:url(data:font/woff2;base64,${font('great-vibes', 'great-vibes-latin-400-normal.woff2')})}
@font-face{font-family:Serif;src:url(data:font/woff2;base64,${font('cormorant-garamond', 'cormorant-garamond-latin-600-normal.woff2')})}`;

const W = 930, H = 820, SCALE = 3;

// ---- colorways ---------------------------------------------------------
const WAYS = {
  'noir-classic': { bg: null, text: '#111', echo: '#111', line: '#111', accent: '#111', echoOp: 0.35 },
  'pink-champagne': { bg: null, text: '#111', echo: '#ff4fa3', line: 'url(#gold)', accent: '#ff4fa3', echoOp: 1 },
  'black-gold': { bg: '#0b0b0d', text: 'url(#gold)', echo: '#ff4fa3', line: 'url(#gold)', accent: '#ff4fa3', echoOp: 1 },
};

// ---- line-art icons (drawn around 0,0, stroke only) --------------------
const sparkle = (x, y, s, c, sw = 2) =>
  `<path d="M${x},${y - s} Q${x},${y} ${x + s},${y} Q${x},${y} ${x},${y + s} Q${x},${y} ${x - s},${y} Q${x},${y} ${x},${y - s}Z" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linejoin="round"/>`;

const bow = (c) => `
  <path d="M0,0 C-30,-38 -78,-34 -74,-4 C-72,24 -30,30 0,0Z"/>
  <path d="M0,0 C30,-38 78,-34 74,-4 C72,24 30,30 0,0Z"/>
  <path d="M-8,-4 C-28,-14 -50,-14 -56,-4" opacity=".6"/>
  <path d="M8,-4 C28,-14 50,-14 56,-4" opacity=".6"/>
  <path d="M-6,6 C-14,30 -26,52 -40,72 L-24,66 L-16,82 C-6,58 0,34 0,8"/>
  <path d="M6,6 C14,30 26,52 40,72 L24,66 L16,82 C6,58 0,34 0,8"/>
  <ellipse cx="0" cy="0" rx="11" ry="13" fill="BG"/>`;

const perfume = () => `
  <rect x="-62" y="0" width="124" height="138" rx="24"/>
  <rect x="-46" y="16" width="92" height="106" rx="14" opacity=".7"/>
  <rect x="-16" y="-20" width="32" height="20"/>
  <path d="M-30,-20 L-34,-66 L34,-66 L30,-20Z"/>
  <path d="M-12,-66 L-14,-20 M12,-66 L14,-20" opacity=".6"/>
  <path d="M-22,70 Q0,58 22,70" opacity=".7"/>`;

const lipstick = () => `
  <rect x="-30" y="40" width="60" height="96" rx="5"/>
  <path d="M-30,62 L30,62" opacity=".6"/>
  <rect x="-22" y="8" width="44" height="32"/>
  <path d="M-17,8 L-17,-42 Q-17,-58 17,-74 L17,8"/>
  <path d="M-17,-30 Q0,-40 17,-52" opacity=".6"/>`;

// side-view stiletto pump, toe on the left
const heel = () => `
  <path d="M-92,40 Q-104,40 -102,30 Q-98,16 -70,10 Q-38,4 -6,-18 Q22,-40 54,-46 L66,-46
           L64,-34 Q60,-30 58,-22 L54,58 L48,58 L44,-6 Q24,2 4,18 Q-30,42 -66,44 Q-84,45 -92,40Z"/>
  <path d="M-70,10 Q-46,-12 -14,-14 Q6,-14 20,-34" opacity=".75"/>
  <path d="M44,58 L58,58" stroke-width="4"/>`;

const diamond = () => `
  <path d="M-40,-14 L-24,-34 L24,-34 L40,-14 L0,40Z"/>
  <path d="M-40,-14 L40,-14 M-24,-34 L-12,-14 L0,-34 L12,-14 L24,-34 M-12,-14 L0,40 L12,-14" opacity=".75"/>`;

const crown = () => `
  <path d="M-60,30 L-68,-30 L-34,0 L0,-46 L34,0 L68,-30 L60,30Z"/>
  <path d="M-60,30 L60,30 L58,46 L-58,46Z"/>
  <circle cx="-68" cy="-36" r="6"/><circle cx="0" cy="-53" r="7"/><circle cx="68" cy="-36" r="6"/>
  <circle cx="0" cy="38" r="3"/><circle cx="-30" cy="38" r="3"/><circle cx="30" cy="38" r="3"/>`;

function pearls(cx, cy, w, sag, n, r) {
  let s = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = cx - w / 2 + w * t, y = cy + sag * 4 * t * (1 - t);
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`;
  }
  return s;
}

const icon = (x, y, s, body, c, bg, rot = 0) =>
  `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})" fill="none" stroke="${c}" stroke-width="${2.4 / s}" stroke-linejoin="round" stroke-linecap="round">${body.replaceAll('BG', bg || 'none')}</g>`;

function svg(way) {
  const k = WAYS[way];
  const bgFill = k.bg || 'none';
  const knotBg = k.bg || '#fff';
  const L = 232, R = 697; // front / back centers
  const ruleY1 = 30, ruleY2 = H - 30;
  const frame = [ruleY1, ruleY2].map((y, i) => {
    const d = i ? -8 : 8;
    return `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="${k.line}" stroke-width="2.4"/>
            <line x1="0" x2="${W}" y1="${y + d}" y2="${y + d}" stroke="${k.line}" stroke-width="1"/>`;
  }).join('');

  const scriptAttrs = `font-family="Script" font-size="112" text-anchor="middle"`;
  const textBlock = `
    <text x="${L}" y="245" font-family="Serif" font-size="30" letter-spacing="14" text-anchor="middle" fill="${k.text}">CERTIFIED</text>
    ${sparkle(L - 150, 236, 9, k.accent)} ${sparkle(L + 152, 236, 9, k.accent)}
    <text x="${L + 5}" y="404" ${scriptAttrs} fill="none" stroke="${k.echo}" stroke-width="2" opacity="${k.echoOp}">Glam Girl</text>
    <text x="${L}" y="400" ${scriptAttrs} fill="${k.text}">Glam Girl</text>
    <line x1="${L - 150}" x2="${L - 22}" y1="468" y2="468" stroke="${k.line}" stroke-width="1.6"/>
    <line x1="${L + 22}" x2="${L + 150}" y1="468" y2="468" stroke="${k.line}" stroke-width="1.6"/>
    ${icon(L, 468, 0.3, diamond(), k.line, null)}
    <text x="${L}" y="520" font-family="Serif" font-size="20" letter-spacing="5" text-anchor="middle" fill="${k.text}">CLASSY · BOUGIE · BLESSED</text>
    ${icon(L, 640, 0.62, bow(), k.line, knotBg)}
    ${icon(L, 135, 0.7, crown(), k.line, null)}`;

  const collage = `
    ${icon(R - 130, 300, 1.05, perfume(), k.line, null, -6)}
    ${icon(R + 20, 280, 1.0, lipstick(), k.line, null, 10)}
    ${icon(R + 165, 330, 0.75, diamond(), k.accent, null, 14)}
    ${icon(R - 10, 560, 1.35, heel(), k.line, null, -4)}
    ${icon(R + 165, 520, 0.7, bow(), k.accent, knotBg, 12)}
    <g fill="none" stroke="${k.line}" stroke-width="2">${pearls(R, 650, 380, 70, 26, 6.5)}</g>
    <text x="${R}" y="160" font-family="Script" font-size="62" text-anchor="middle" fill="${k.text}">stay glam</text>`;

  const sparkles = [[90, 110, 12], [380, 120, 8], [455, 300, 10], [60, 420, 9], [420, 700, 12], [560, 120, 9],
    [880, 140, 13], [520, 450, 8], [890, 640, 10], [610, 720, 8], [130, 720, 9], [790, 210, 7]]
    .map(([x, y, s], i) => sparkle(x, y, s, i % 2 ? k.accent : k.line)).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SCALE}" height="${H * SCALE}" viewBox="0 0 ${W} ${H}">
  <defs><linearGradient id="gold" gradientUnits="userSpaceOnUse" spreadMethod="reflect" x1="0" y1="0" x2="180" y2="140">
    <stop offset="0" stop-color="#b8862a"/><stop offset=".35" stop-color="#f6dc8c"/>
    <stop offset=".6" stop-color="#d4a03c"/><stop offset="1" stop-color="#f3d27a"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="${bgFill}"/>
  ${frame}${textBlock}${collage}${sparkles}</svg>`;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W * SCALE, height: H * SCALE } });
for (const way of Object.keys(WAYS)) {
  await page.setContent(`<html><head><style>${FACES} html,body{margin:0;background:transparent}</style></head><body>${svg(way)}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/glam-girl-luxe-${way}-20oz-2790x2460.png`, omitBackground: true, clip: { x: 0, y: 0, width: W * SCALE, height: H * SCALE } });
  console.log('wrote', way);
}
await browser.close();
