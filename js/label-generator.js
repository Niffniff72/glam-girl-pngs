// Candle label generator. Everything is drawn on a canvas at 300 DPI, so what you see is what prints.
{
const DPI = 300;
const $ = id => document.getElementById(id);
const ART = 1254;                                   // the label art is 1254 x 1254 px

// ---- Things you can edit -------------------------------------------------
// Each idea: [top line, big words, ribbon]
const TONES = {
  Romantic: [['You Make Life', 'Sweeter', 'Just for You'], ['Forever', 'My Favorite', 'Love You Always'], ['Still Falling', 'For You', 'Happy Valentine\u2019s Day']],
  Sweet: [['You Are', 'So Loved', 'Chosen & Cherished'], ['Hello There', 'Sweet Soul', 'Made With Love'], ['You Light Up', 'My World', 'Just Because']],
  Funny: [['Prayed Up &', 'Pretty Unbothered', 'Light Me & Relax'], ['Smells Better', 'Than Your Ex', 'Happy Valentine\u2019s Day'], ['My Love Language', 'Is Candles', 'Treat Yourself']],
  Faith: [['Loved By God', 'Blessed', 'Covered by Grace'], ['Peace', 'Be Still', 'Rest in His Grace'], ['His Love', 'Never Fails', '1 Corinthians 13:8']],
  'Self-love': [['Note to Self', 'I Am Loved', 'Pour Into You'], ['My Own', 'Valentine', 'And I\u2019m Worth It'], ['Soft Life', 'Loading', 'Do Not Disturb']],
};
const STYLES = {                                     // font: the lettering each design starts with
  roses: { name: 'Bow & roses', font: 'Playball', tone: 'Romantic', idea: 0, colors: ['chocolate', 'hotpink', 'blush'] },
  bear: { name: 'Sassy bear', font: 'Cinzel Decorative', tone: 'Funny', idea: 0, colors: ['black', 'softpink', 'ivory'] },
  // Sticker designs keep their own lettering until the big words change; then a plaque covers it from y = `top` down.
  // `plain`: a version of the art with no words, sitting on the plaque with her legs over the front: file, x, y, size.
  // `tuck`: the plaque goes in front instead, just under her feet.
  // `textTop`: where the words start, below her shoes.
  // `own`: words already in the art. `ribbon`: x, y, width, height, and how much the ribbon bows.
  loved: { name: 'So Loved', art: 'so-loved', own: 'So Loved', banner: 'Chosen & Cherished', top: 896, plain: ['so-loved-girl', 262, 2, 1076], textTop: 1082, ribbon: [532, 1388, 588, 92, 24] },
  soul: { name: 'Sweet Soul', art: 'sweet-soul', own: 'Sweet Soul', banner: 'Made With Love', top: 968, plain: ['sweet-soul-girl', 128, 20, 1344], tuck: true, ribbon: [550, 1405, 524, 88, 20] },
  honey: { name: 'Sweet as Honey', art: 'sweet-as-honey', own: 'Sweet as Honey', banner: 'Covered by Grace', top: 824, plain: ['sweet-as-honey-girl', 262, 4, 1090], textTop: 1066, ribbon: [546, 1370, 546, 92, 24] },
  berry: { name: 'Berry Blessed', art: 'berry-blessed', own: 'Berry Blessed', banner: 'Favored & Flourishing', top: 836, plain: ['berry-blessed-girl', 255, -12, 1090], textTop: 1050, ribbon: [500, 1352, 640, 100, 30] },
};
for (const k in STYLES) if (STYLES[k].art) Object.assign(STYLES[k], { font: 'Lobster', tone: 'Sweet', words: ['', STYLES[k].own, STYLES[k].banner], colors: ['softpink', 'ivory', 'black'] });
const COLORS = {
  black: { name: 'Black & hot pink', panel: ['#2c2129', '#0d090c'], dot: '#1a1217', text: '#f3cd84', halo: '#ffd3e4' },
  softpink: { name: 'Soft pink', panel: ['#ffe3ec', '#f7b3cb'], dot: '#f9c3d6', text: '#6b0f3c', halo: '#ffffff' },
  ivory: { name: 'Ivory', panel: ['#fffdf6', '#f3e3c6'], dot: '#f8edd8', text: '#5a3010', halo: '#ffffff' },
  chocolate: { name: 'Chocolate & red', panel: ['#45200c', '#260d02'], dot: '#5c1a10' },
  hotpink: { name: 'Black & hot pink', panel: ['#231c22', '#0d0a0c'], dot: '#e02a86' },
  blush: { name: 'Chocolate & blush', panel: ['#45200c', '#260d02'], dot: '#f0a3b8' },
};
const SIZES = {
  fancy: { name: '3" fancy cut', w: 3, h: 3 },
  round: { name: '2.5" round', w: 2.5, h: 2.5 },
  wide: { name: '3.5 x 2.5"', w: 3.5, h: 2.5, art: [.1, .11, 2.28], panel: [2.4, .3, .92, 1.9] },
  small: { name: '3 x 2"', w: 3, h: 2, art: [.09, .1, 1.8], panel: [1.93, .24, .88, 1.52] },
  tag: { name: 'Gift tag 2 x 3.5"', w: 2, h: 3.5, art: [.12, .44, 1.76], panel: [.25, 2.29, 1.5, 1.0] },
};
const WARNING = ['Burn within sight.', 'Keep away from things that catch fire.', 'Keep away from children and pets.'];
const TIPS = ['Trim wick to 1/4 in. before lighting.', 'Burn no longer than 4 hours at a time.', 'Stop when 1/2 in. of wax remains.'];
// --------------------------------------------------------------------------

const FIELDS = ['line1', 'big', 'banner', 'small', 'font', 'scent', 'weight', 'kind', 'biz', 'allergens'];
let S = {
  line1: 'You Make Life', big: 'Sweeter', banner: 'Just for You', small: 'A Candle Gift', font: 'Playball',
  scent: 'Vanilla Cashmere', weight: 'Net Wt 8 oz (227 g)', kind: 'Hand-poured soy candle', biz: '', allergens: '',
  style: 'roses', tone: 'Romantic', idea: 0, color: 'chocolate', size: 'fancy', view: 'front', v: 2,
};
const KEY = 'glam-label-v1';
const adopt = o => { if (o) for (const k in S) if (typeof o[k] === typeof S[k]) S[k] = o[k];
  if (o && o.v !== 2) { S.font = 'Playball'; S.v = 2; }   // labels saved before the swirly lettering switch to it
 
  if (!STYLES[S.style]) S.style = 'roses'; if (!TONES[S.tone]) S.tone = 'Romantic'; if (!STYLES[S.style].colors.includes(S.color)) S.color = STYLES[S.style].colors[0]; if (!SIZES[S.size]) S.size = 'fancy'; };
try { adopt(JSON.parse(localStorage.getItem(KEY))); } catch {}

const art = {};
const loadArt = k => art[k] ||= new Promise((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('art')); i.src = `assets/label-generator/${k}.webp`;
});

let original;                                       // the hand-lettered "Sweeter" from the original art
const isOriginal = () => S.font === 'Playball' && S.big.trim().toLowerCase() === 'sweeter' && S.line1.trim();
let smallest;                                       // smallest text on the label, in points
const GOLD = [[0, '#fff3c4'], [.35, '#f6cf7a'], [.6, '#d99a35'], [1, '#ffe3a0']];
const SHINY = [[0, '#ff9fcb'], [.25, '#ff5aa5'], [.6, '#e0187a'], [1, '#ff7db8']];
let flatInk = '#f3cd84';                            // small text color, set by the label color
const spots = {};
/** Leopard print, drawn once per color as a repeating tile. */
function leopard(c, base, mid, spot, px) {
  const t = spots[base] ||= (() => {
    const k = document.createElement('canvas'), N = k.width = k.height = 240, d = k.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    d.fillStyle = base; d.fillRect(0, 0, N, N); d.lineCap = 'round';
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      const x = i * 40 + (j % 2) * 20 + r() * 10, y = j * 40 + r() * 10, a = r() * 7, q = 9 + r() * 4;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
        d.fillStyle = mid; d.beginPath(); d.arc(x + ox, y + oy, q * .8, 0, 7); d.fill(); d.strokeStyle = spot; d.lineWidth = 7.5;
        for (const [f, g] of [[0, 1.5], [2.1, 1.5], [4.2, 1.2]]) { d.beginPath(); d.arc(x + ox, y + oy, q, a + f, a + f + g); d.stroke(); }
      }
    }
    return k;
  })();
  const p = c.createPattern(t, 'repeat'), z = px / 215; p.setTransform(new DOMMatrix([z, 0, 0, z, 0, 0])); return p;
}
const CREAM = [[0, '#fffaf2'], [.45, '#fbe3c8'], [.75, '#e9bd8f'], [1, '#fff0d8']];

/** Where the first and last letters touch the baseline, as x offsets for 100px text. The curls grow from there. */
const feetCache = {};
function feet(face, row) {
  return feetCache[face + row] ||= (() => {
    const k = document.createElement('canvas'), c = k.getContext('2d', { willReadFrequently: true }), pad = 60;
    c.font = face; k.width = Math.ceil(c.measureText(row).width) + pad * 2; k.height = 20;
    c.font = face; c.fillText(row, pad, 18);
    const d = c.getImageData(0, 0, k.width, 16).data; let l = 1e9, r = -1;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 128) { const x = (i >> 2) % k.width; l = Math.min(l, x); r = Math.max(r, x); }
    return r < 0 ? [0, k.width - pad * 2] : [l - pad, r - pad];
  })();
}
/** A brush stroke along a curve: thin at both ends, `fat` in the middle. */
function brush(points, fat, peak = .5) {
  const [p0, ...rest] = points, line = []; let a = p0;
  for (let i = 0; i < rest.length; i += 3) {
    const [b, c, d] = rest.slice(i, i + 3);
    for (let n = i ? 1 : 0; n <= 24; n++) { const t = n / 24, u = 1 - t; line.push([0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t * t * t * d[j])); }
    a = d;
  }
  const N = line.length - 1, L = [], R = [];
  line.forEach(([x, y], i) => {
    const q = line[Math.max(0, i - 1)], s = line[Math.min(N, i + 1)], dx = s[0] - q[0], dy = s[1] - q[1], m = Math.hypot(dx, dy) || 1;
    const t = i / N, e = t < peak ? t / peak : (1 - t) / (1 - peak), wd = fat * (.12 + .88 * Math.sin(e * Math.PI / 2) ** 1.3) / 2;
    L.push([x - dy / m * wd, y + dx / m * wd]); R.unshift([x + dy / m * wd, y - dx / m * wd]);
  });
  const p = new Path2D(); [...L, ...R].forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p;
}
const CURL_L = .5, CURL_R = .62;                    // room for the curls, as a share of letter height

/** Draw text centered in a box, shrinking it until it fits. Two lines are used when that reads bigger. */
function fitText(c, text, { x, y, w, h, font, weight = 400, max = 400, look, lines = 1, arc = 0, track = 0, curls = false }) {
  text = text.trim(); if (!text) return;
  const face = px => `${weight} ${px}px "${font}"`;
  c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  if ('letterSpacing' in c) c.letterSpacing = track * 100 + 'px';
  c.font = face(100);
  const box = t => { const m = c.measureText(t); return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight }; };
  const layout = rows => {
    const b = rows.map(box), gap = 12, z = b[b.length - 1];
    b.forEach(r => { r.pl = r.pr = 0; });
    if (curls) { b[0].pl = b[0].a * CURL_L; z.pr = z.a * CURL_R; z.d = Math.max(z.d, z.a * .14); }
    b.forEach(r => { r.w += r.pl + r.pr; });
    const H = b.reduce((s, r) => s + r.a + r.d, 0) + gap * (rows.length - 1);
    return { rows, b, gap, H, k: Math.min(w / Math.max(...b.map(r => r.w)), h / H, max / 100) };
  };
  let best = layout([text]), two = null;
  const words = text.split(/\s+/);
  for (let i = 1; lines > 1 && i < words.length; i++) {
    const t = layout([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
    if (!two || t.k > two.k) two = t;
  }
  if (two && two.k > best.k * 1.12) best = two;
  const px = best.k * 100; c.font = face(px);
  if ('letterSpacing' in c) c.letterSpacing = track * px + 'px';
  smallest = Math.min(smallest, px * c.getTransform().a / DPI * 72);
  let top = y + (h - best.H * best.k) / 2;
  best.rows.forEach((row, n) => {
    const b = best.b[n], x0 = x + (w - b.w * best.k) / 2 + (b.l + b.pl) * best.k, base = top + b.a * best.k;
    const glyphs = arc ? [...row].map((ch, i) => [ch, c.measureText([...row].slice(0, i).join('')).width]) : [[row, 0]];
    const each = f => glyphs.forEach(([ch, dx]) => {
      if (!arc) return f(ch, x0, base);
      const mid = x0 + dx + c.measureText(ch).width / 2, u = (mid - x - w / 2) / (w / 2);
      c.save(); c.translate(mid, base + arc * u * u); c.rotate(Math.atan(2 * arc * u / (w / 2)));
      f(ch, x0 + dx - mid, 0); c.restore();
    });
    // Curls at the start of the first row and the end of the last, like the original lettering
    const swirls = [], q = b.a * best.k;
    if (b.pl || b.pr) {
      const [fl, fr] = feet(face(100), row).map(v => x0 + v * best.k), left = x0 - b.l * best.k, right = x0 + b.r * best.k, P = (px, py) => [px, base - py * q];
      if (b.pl) swirls.push(brush([P(left + .1 * q, .70), P(left - .16 * q, .80), P(left - .46 * q, .56), P(left - .42 * q, .28), P(left - .39 * q, .06), P(left - .16 * q, -.06), [fl + .06 * q, base - .05 * q]], .15 * q, .5));
      if (b.pr) swirls.push(brush([[fr - .08 * q, base - .05 * q], P(fr + .06 * q, -.10), P(right + .06 * q, -.12), P(right + .24 * q, -.06), P(right + .54 * q, .04), P(right + .60 * q, .42), P(right + .34 * q, .44), P(right + .17 * q, .45), P(right + .12 * q, .28), P(right + .22 * q, .20)], .12 * q, .42));
    }
    if (look === 'ink') { c.fillStyle = c.strokeStyle = '#3b1408'; c.lineWidth = px * .012; each((t, a, b) => { c.fillText(t, a, b); c.strokeText(t, a, b); }); }
    else if (look === 'flat') { c.fillStyle = flatInk; each((t, a, b) => c.fillText(t, a, b)); }
    else {
      const cream = look === 'cream', fat = cream && font === 'Playball' ? px * .022 : 0, y0 = arc ? -b.a * best.k : top, y1 = arc ? b.d * best.k : top + (b.a + b.d) * best.k;
      const g = c.createLinearGradient(0, y0, 0, y1); for (const s of cream ? CREAM : GOLD) g.addColorStop(...s);
      const scale = c.getTransform().a;
      if (look === 'bubblegold' || look === 'bubblepink') {                    // puffy letters with a white edge, like the sticker art
        const fill = c.createLinearGradient(0, y0, 0, y1); for (const s of look === 'bubblegold' ? GOLD : SHINY) fill.addColorStop(...s);
        c.save(); c.shadowColor = 'rgba(110,10,60,.45)'; c.shadowBlur = 8 * scale; c.shadowOffsetY = 6 * scale; c.strokeStyle = '#e0468f'; c.lineWidth = px * .2; each((t, a, b) => c.strokeText(t, a, b)); c.restore();
        c.strokeStyle = '#fff'; c.lineWidth = px * .165; each((t, a, b) => c.strokeText(t, a, b));
        c.strokeStyle = look === 'bubblegold' ? '#a5651a' : '#c2116a'; c.lineWidth = px * .035; each((t, a, b) => c.strokeText(t, a, b));
        c.fillStyle = fill; each((t, a, b) => c.fillText(t, a, b));
        top += (b.a + b.d + best.gap) * best.k; return;
      }
      if (look === 'pink' || look === 'leopink' || look === 'leotan') {      // chunky gold-rimmed letters for the bear
        const fill = look === 'leopink' ? leopard(c, '#f2348f', '#c3126a', '#2a0716', px) : look === 'leotan' ? leopard(c, '#efb566', '#a9672a', '#2a1307', px) : c.createLinearGradient(0, y0, 0, y1);
        if (look === 'pink') for (const s of SHINY) fill.addColorStop(...s);
        const rim = c.createLinearGradient(0, y0, 0, y1); for (const s of GOLD) rim.addColorStop(...s);
        c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 8 * scale; c.shadowOffsetY = 6 * scale; c.strokeStyle = '#3d1c05'; c.lineWidth = px * .125; each((t, a, b) => c.strokeText(t, a, b)); c.restore();
        c.strokeStyle = rim; c.lineWidth = px * .095; each((t, a, b) => c.strokeText(t, a, b));
        c.strokeStyle = '#6d3208'; c.lineWidth = px * .028; each((t, a, b) => c.strokeText(t, a, b));
        c.fillStyle = fill; each((t, a, b) => c.fillText(t, a, b));
        top += (b.a + b.d + best.gap) * best.k; return;
      }
      c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 9 * scale; c.shadowOffsetX = 3 * scale; c.shadowOffsetY = 6 * scale;
      c.strokeStyle = '#7a4710'; c.lineWidth = px * (cream ? .055 : .045) + fat; each((t, a, b) => c.strokeText(t, a, b)); swirls.forEach(p => { c.lineWidth = px * .055; c.stroke(p); }); c.restore();
      c.strokeStyle = cream ? '#eab552' : '#ffe9ad'; c.lineWidth = px * (cream ? .034 : .018) + fat; each((t, a, b) => c.strokeText(t, a, b)); swirls.forEach(p => { c.lineWidth = px * .034; c.stroke(p); });
      c.fillStyle = c.strokeStyle = g; if (fat) { c.lineWidth = fat; each((t, a, b) => c.strokeText(t, a, b)); }
      each((t, a, b) => c.fillText(t, a, b)); swirls.forEach(p => c.fill(p));
    }
    top += (b.a + b.d + best.gap) * best.k;
  });
  c.restore();
}

/** The bow-and-roses art with the customer's words, in a square of side `side` at x, y. */
function drawArt(c, img, x, y, side, panel) {
  c.save(); c.translate(x, y); c.scale(side / ART, side / ART);
  c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, ART, ART);
  const has1 = S.line1.trim(), script = S.font, wt = weightOf(script);
  fitText(c, S.line1, { x: 235, y: 377, w: 782, h: 100, font: 'Playfair Display', weight: 700, max: 122, look: 'gold', arc: 20 });
  if (original) {
    c.save(); const f = c.getTransform().a; c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 9 * f; c.shadowOffsetX = 3 * f; c.shadowOffsetY = 6 * f;
    c.drawImage(original, 0, 0, ART, ART); c.restore();
  } else fitText(c, S.big, { x: 172, y: has1 ? 510 : 400, w: 906, h: has1 ? 198 : 306, font: script, weight: wt, max: 330, look: 'cream', lines: 2, curls: script === 'Playball' && S.big.trim().length <= 20 });
  if (panel) fitText(c, S.small, { x: 392, y: 876, w: 470, h: 42, font: 'Cinzel', weight: 700, max: 44, look: 'flat', track: .06 });
  else {
    const both = S.weight.trim();
    fitText(c, S.scent, { x: 382, y: both ? 865 : 876, w: 490, h: both ? 35 : 42, font: 'Cinzel', weight: 700, max: 44, look: 'flat', track: .06 });
    fitText(c, S.weight, { x: 440, y: S.scent.trim() ? 908 : 882, w: 374, h: 29, font: 'Montserrat', weight: 700, max: 30, look: 'flat' });
  }
  fitText(c, S.banner, { x: 402, y: 976, w: 446, h: 84, font: script, weight: wt, max: 92, look: 'ink' });
  c.restore();
}

/** Text made taller to use the height it has, like the tall letters in the original bear art. */
function tallText(c, text, o) {
  text = text.trim(); if (!text) return;
  c.font = `${o.weight} 100px "${o.font}"`;
  const m = c.measureText(text), k = Math.min(o.w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), (o.max || 999) / 100);
  const sy = Math.max(1, Math.min(tallest(o.font), o.h / ((m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * k)));
  c.save(); c.translate(0, o.y); c.scale(1, sy); fitText(c, text, { ...o, y: 0, h: o.h / sy }); c.restore();
}
const tallest = font => font === 'Cinzel Decorative' ? 1.75 : font === 'Playfair Display' ? 1.4 : 1.15;

/** Stack a phrase in rows that each fill the width, like the original bear lettering. */
function stack(c, text, { x, y, w, h, font, weight, looks, one = 'leotan' }) {
  const words = text.trim().split(/\s+/).filter(Boolean); if (!words.length) return;
  c.font = `${weight} 100px "${font}"`;
  const size = t => { const m = c.measureText(t); return [m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent]; };
  let best = null;
  for (let mask = 0; mask < 1 << (words.length - 1); mask++) {
    const rows = [[words[0]]]; for (let i = 1; i < words.length; i++) mask >> (i - 1) & 1 ? rows.push([words[i]]) : rows.at(-1).push(words[i]);
    if (rows.length > 3) continue;
    const r = rows.map(q => { const t = q.join(' '), [tw, th] = size(t), cap = h * (rows.length === 1 && one !== 'leotan' ? 1 : .52), k = Math.min(w / tw, cap / th); return { t, k, h: Math.min(th * k * tallest(font), cap) }; });
    const gap = 24, sum = r.reduce((s, q) => s + q.h, 0) + gap * (r.length - 1), f = Math.min(1, h / sum), score = Math.min(...r.map(q => q.k)) * f;
    if (!best || score > best.score * 1.05) best = { r, gap, sum, f, score };
  }
  let yy = y + (h - best.sum * best.f) / 2;
  best.r.forEach((q, i) => { tallText(c, q.t, { x, y: yy, w, h: q.h * best.f, font, weight, look: best.r.length === 1 ? one : looks[Math.min(i, looks.length - 1)] }); yy += (q.h + best.gap) * best.f; });
}
const weightOf = f => ({ 'Playfair Display': 700, 'Cinzel Decorative': 900 })[f] || 400;

/** The bear design, in a square of side `side`. `frame` draws the gold-edged shape for the fancy cut. */
function drawBear(c, bear, swoosh, x, y, side, panel, frame) {
  c.save(); c.translate(x, y); c.scale(side / ART, side / ART); c.imageSmoothingQuality = 'high';
  const { halo, panel: [hi, lo] } = COLORS[S.color], font = S.font, weight = weightOf(font);
  if (frame) {
    const shape = i => { const a = 14 + i, b = ART - a, r = 105, p = new Path2D(); p.moveTo(a + r, a); p.lineTo(b - r, a); p.arc(b, a, r, Math.PI, Math.PI / 2, true); p.lineTo(b, b - r); p.arc(b, b, r, -Math.PI / 2, Math.PI, true); p.lineTo(a + r, b); p.arc(a, b, r, 0, -Math.PI / 2, true); p.lineTo(a, a + r); p.arc(a, a, r, Math.PI / 2, 0, true); p.closePath(); return p; };
    const g = c.createRadialGradient(627, 560, 0, 627, 627, 850); g.addColorStop(0, hi); g.addColorStop(1, lo);
    c.fillStyle = g; c.fill(shape(0)); c.lineJoin = 'round'; goldLine(c, shape(0), 20); goldLine(c, shape(26), 4);
  }
  tallText(c, S.line1, { x: 150, y: 84, w: 954, h: 172, font, weight, max: 230, look: 'leopink' });
  const has1 = S.line1.trim(), top = has1 ? 288 : 130, bh = has1 ? 700 : 800, bw = bh * bear.width / bear.height, by = 965 - bh, bx = has1 ? 66 : 50;
  const o = document.createElement('canvas'); o.width = Math.ceil(bw + 40); o.height = Math.ceil(bh + 40);
  const d = o.getContext('2d'); d.imageSmoothingQuality = 'high';                       // thin light edge so the black outfit shows on black
  for (let i = 0; i < 24; i++) d.drawImage(bear, 20 + 6 * Math.cos(i * Math.PI / 12), 20 + 6 * Math.sin(i * Math.PI / 12), bw, bh);
  d.globalCompositeOperation = 'source-in'; d.fillStyle = halo; d.fillRect(0, 0, o.width, o.height); d.globalCompositeOperation = 'source-over'; d.drawImage(bear, 20, 20, bw, bh);
  const f = c.getTransform().a; c.save(); c.shadowColor = 'rgba(60,0,30,.5)'; c.shadowBlur = 14 * f; c.shadowOffsetY = 7 * f; c.drawImage(o, bx - 20, by - 20); c.restore();
  const tx = bx + bw + 34, tw = 1184 - tx;
  stack(c, S.big, { x: tx, y: top, w: tw, h: 742 - top, font, weight, looks: ['pink', 'leotan'] });
  const sw = tw * .9; c.drawImage(swoosh, tx + (tw - sw) / 2, 752, sw, sw * swoosh.height / swoosh.width);
  if (panel) fitText(c, S.small, { x: tx + 8, y: 902, w: tw - 16, h: 48, font: 'Cinzel', weight: 700, max: 46, look: 'flat', track: .04 });
  else {
    const both = S.weight.trim() && S.scent.trim();
    fitText(c, S.scent, { x: tx + 8, y: 886, w: tw - 16, h: 46, font: 'Cinzel', weight: 700, max: 48, look: 'flat', track: .04 });
    fitText(c, S.weight, { x: tx + 40, y: both ? 942 : 896, w: tw - 80, h: 32, font: 'Montserrat', weight: 700, max: 32, look: 'flat' });
  }
  ribbon(c, 0);
  c.restore();
}

/** A gold ribbon with the customer's words, moved down by `dy`. */
function ribbon(c, dy) {
  if (!S.banner.trim()) return;
  const f = c.getTransform().a, font = S.font;
  c.save(); c.translate(0, dy);
  {
    const L = 210, R = 1044, T = 1010, B = 1128, g = c.createLinearGradient(L, 0, R, 0);
    [[0, '#b9771f'], [.12, '#f0c674'], [.5, '#ffedc0'], [.88, '#f0c674'], [1, '#b9771f']].forEach(s => g.addColorStop(...s));
    const tail = m => { const X = v => m ? 1254 - v : v, p = new Path2D(); p.moveTo(X(270), T + 26); p.lineTo(X(146), T + 26); p.lineTo(X(186), T + 80); p.lineTo(X(146), B + 24); p.lineTo(X(270), B + 24); p.closePath(); return p; };
    c.lineJoin = 'round'; c.strokeStyle = '#7a4710'; c.lineWidth = 4;
    for (const m of [0, 1]) { c.fillStyle = '#c98a30'; c.fill(tail(m)); c.stroke(tail(m)); c.fillStyle = '#6d3c0b'; const X = v => m ? 1254 - v : v, p = new Path2D(); p.moveTo(X(L), B); p.lineTo(X(270), B); p.lineTo(X(270), B + 24); p.closePath(); c.fill(p); }
    const body = new Path2D(`M${L} ${T}H${R}V${B}H${L}Z`); c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 10 * f; c.shadowOffsetY = 4 * f; c.fillStyle = g; c.fill(body); c.restore(); c.stroke(body);
    c.lineWidth = 2; c.strokeStyle = '#a5651a'; c.stroke(new Path2D(`M${L + 8} ${T + 9}H${R - 8}M${L + 8} ${B - 9}H${R - 8}`));
    fitText(c, S.banner, { x: L + 50, y: T + 17, w: R - L - 100, h: B - T - 34, font: font === 'Cinzel Decorative' || STYLES[S.style].art && font === 'Lobster' ? 'Playball' : font, weight: font === 'Playfair Display' ? 700 : 400, max: 92, look: 'ink' });
  }
  c.restore();
}

/** The sticker designs: original art on a white sticker edge, with a small tab for the scent and weight. */
function drawSticker(c, img, x, y, side, panel) {
  const o = STYLES[S.style], [hi, lo] = COLORS[S.color].panel, N = Math.ceil(side), f = N / 1684, own = isOwn();
  const k = document.createElement('canvas'); k.width = k.height = N;
  const d = k.getContext('2d'); d.imageSmoothingQuality = 'high'; d.scale(f, f); d.translate(42, -6);
  const fill = (p, a, b, w) => { const g = d.createLinearGradient(0, a, 0, b); g.addColorStop(0, hi); g.addColorStop(1, lo); d.fillStyle = g; d.fill(p); goldLine(d, p, w); };
  const two = S.scent.trim() && S.weight.trim(), tab = panel ? S.small.trim() : S.scent.trim() || S.weight.trim();
  if (tab) fill(rounded(390, 1440, 820, 212, 60), 1440, 1652, 9);
  if (own) d.drawImage(img, 0, 0, 1600, 1600); else if (o.tuck) d.drawImage(img, 0, 0, img.width, img.height * .9, o.plain[1], o.plain[2], o.plain[3], o.plain[3] * img.height / img.width * .9); else if (!o.plain) d.drawImage(img, 0, 0, 1600, 1490, 0, 0, 1600, 1490);   // the plaque hides the old words and ribbon
  if (own) {
    const [rx, ry, rw, rh, arc] = o.ribbon;
    fitText(d, S.banner, { x: rx, y: ry, w: rw, h: rh - arc * .7, font: /Cinzel|Lobster/.test(S.font) ? 'Playball' : S.font, weight: S.font === 'Playfair Display' ? 700 : 400, max: 92, look: 'ink', arc });
  } else {
    const T = o.top, W0 = o.textTop || T + 45; fill(rounded(150, T, 1300, 1522 - T, 70), T, 1522, 14);
    const p = rounded(172, T + 22, 1256, 1478 - T, 52); goldLine(d, p, 3);
    if (o.plain && !o.tuck) { d.save(); d.clip(rounded(150, T, 1300, 1522 - T, 70)); d.shadowColor = 'rgba(110,10,60,.45)'; d.shadowBlur = 14 * f; d.shadowOffsetY = 8 * f; d.drawImage(img, ...o.plain.slice(1), o.plain[3]); d.restore(); d.drawImage(img, ...o.plain.slice(1), o.plain[3]); }
    const has1 = S.line1.trim(), room = (S.banner.trim() ? 1346 : 1480) - W0, h1 = has1 ? Math.min(150, room * .34) : 0;
    tallText(d, S.line1, { x: 230, y: W0, w: 1140, h: h1, font: S.font, weight: weightOf(S.font), max: 190, look: 'bubblegold' });
    stack(d, S.big, { x: 230, y: W0 + h1 + (has1 ? 18 : 0), w: 1140, h: room - h1 - (has1 ? 18 : 0), font: S.font, weight: weightOf(S.font), looks: ['bubblepink'], one: 'bubblepink' });
    d.save(); d.translate(173, 0); ribbon(d, 354); d.restore();
  }
  if (tab) {
    const t = (s, yy, h, font, max, track) => fitText(d, s, { x: 460, y: yy, w: 680, h, font, weight: 700, max, look: 'flat', track });
    if (panel) t(S.small, 1564, 50, 'Cinzel', 56, .04);
    else { t(S.scent, two ? 1540 : 1560, two ? 44 : 52, 'Cinzel', 54, .04); t(S.weight, S.scent.trim() ? 1594 : 1568, 36, 'Montserrat', 40); }
  }
  const e = document.createElement('canvas'); e.width = e.height = N; const q = e.getContext('2d'), r = (own ? 22 : 29) * f;
  // Thicken fine curls a little first, so the edge comes out smooth instead of dotted.
  const m = document.createElement('canvas'); m.width = m.height = N; const mq = m.getContext('2d'), r0 = 5 * f;
  mq.drawImage(k, 0, 0); for (let i = 0; i < 12; i++) mq.drawImage(k, r0 * Math.cos(i * Math.PI / 6), r0 * Math.sin(i * Math.PI / 6));
  for (let i = 0; i < 32; i++) q.drawImage(m, (r - r0) * Math.cos(i * Math.PI / 16), (r - r0) * Math.sin(i * Math.PI / 16));
  q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, N, N); q.globalCompositeOperation = 'source-over'; q.drawImage(k, 0, 0);
  c.save(); if (S.size !== 'fancy') { c.shadowColor = 'rgba(80,10,45,.35)'; c.shadowBlur = 12; c.shadowOffsetY = 4; } c.drawImage(e, x, y, side, side); c.restore();
}
const isOwn = () => !S.line1.trim() && S.big.trim().toLowerCase() === (STYLES[S.style].own || '').toLowerCase();

function goldLine(c, path, w) {
  const g = c.createLinearGradient(0, 0, c.canvas.width, c.canvas.height);
  ['#ffe9ad', '#b9771f', '#ffe3a0', '#a5651a', '#ffdf94'].forEach((k, i) => g.addColorStop(i / 4, k));
  c.strokeStyle = g; c.lineWidth = w; c.stroke(path);
}
const rounded = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const circle = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); return p; };
const sheet = (w, h) => { const k = document.createElement('canvas'); k.width = Math.round(w * DPI); k.height = Math.round(h * DPI); return k; };

async function front() {
  const z = SIZES[S.size], isBear = S.style === 'bear', sticker = STYLES[S.style].plain && !isOwn() ? STYLES[S.style].plain[0] : STYLES[S.style].art, img = await loadArt(sticker ? sticker : isBear ? 'bear' : 'sweeter-' + S.color), swoosh = isBear && await loadArt('bear-swoosh'), k = sheet(z.w, z.h), c = k.getContext('2d'), W = k.width, H = k.height;
  smallest = 99; original = S.style === 'roses' && isOriginal() ? await loadArt('word-sweeter') : null;
  flatInk = COLORS[S.color].text || '#f3cd84';
  const place = (x, y, side, panel, frame) => sticker ? drawSticker(c, img, x, y, side, panel) : isBear ? drawBear(c, img, swoosh, x, y, side, panel, frame) : drawArt(c, img, x, y, side, panel);
  if (S.size === 'fancy') { place(0, 0, W, false, true); return k; }
  const [hi, lo] = COLORS[S.color].panel, g = c.createRadialGradient(W / 2, H * .45, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
  g.addColorStop(0, hi); g.addColorStop(1, lo);
  const round = S.size === 'round', body = round ? circle(W / 2, H / 2, W / 2) : rounded(0, 0, W, H, 45);
  c.fillStyle = g; c.fill(body);
  goldLine(c, round ? circle(W / 2, H / 2, W / 2 - 16) : rounded(18, 18, W - 36, H - 36, 32), 9);
  goldLine(c, round ? circle(W / 2, H / 2, W / 2 - 28) : rounded(33, 33, W - 66, H - 66, 22), 2.5);
  if (round) { const s = W * (isBear ? .79 : sticker ? .86 : .8); place((W - s) / 2, (H - s) / 2, s, false, false); return k; }
  const [ax, ay, as] = z.art.map(v => v * DPI); place(ax, ay, as, true, false);
  const [x, y, w, h] = z.panel.map(v => v * DPI);
  const rows = [
    [S.scent, .30, { font: 'Playfair Display', weight: 700, max: 74, look: isBear || sticker ? 'flat' : 'gold', lines: 2 }],
    [S.kind, .19, { font: 'Montserrat', weight: 700, max: 30, look: 'flat', lines: 2 }],
    [S.weight, .16, { font: 'Montserrat', weight: 700, max: 32, look: 'flat' }],
    [S.biz, .20, { font: S.font, max: 56, look: isBear || sticker ? 'flat' : 'cream', lines: 2, weight: weightOf(S.font) }],
  ].filter(r => r[0].trim());
  const gap = h * .05, used = rows.reduce((s, r) => s + r[1] * h, 0) + gap * (rows.length - 1);
  let yy = y + (h - used) / 2;
  for (const [t, share, o] of rows) { fitText(c, t, { x, y: yy, w, h: share * h, ...o }); yy += share * h + gap; }
  if (S.size === 'tag') {                           // punched hole for ribbon
    const p = circle(W / 2, 78, 25); goldLine(c, p, 12); c.globalCompositeOperation = 'destination-out'; c.fill(p);
  }
  return k;
}

function back() {
  const k = sheet(2, 2), c = k.getContext('2d'), W = k.width;
  c.fillStyle = '#fffaf2'; c.fill(circle(W / 2, W / 2, W / 2)); goldLine(c, circle(W / 2, W / 2, W / 2 - 12), 6);
  c.fillStyle = '#1d0f0a'; c.textAlign = 'center';
  // Center whatever is filled in, so blank fields do not leave a gap at the bottom
  const noteRows = [];
  if (S.allergens.trim()) {
    c.font = '700 19px Montserrat'; noteRows.push('');
    for (const w of S.allergens.trim().split(/\s+/)) { const r = noteRows.length - 1, t = (noteRows[r] + ' ' + w).trim(); if (noteRows[r] && r < 2 && c.measureText(t).width > [410, 350, 270][r]) noteRows.push(w); else noteRows[r] = t; }
  }
  const topY = S.biz.trim() ? 52 : 100, endY = noteRows.length ? 458 + noteRows.length * 25 : S.weight.trim() ? 450 : S.scent.trim() || S.kind.trim() ? 418 : 370;
  const shift = Math.max(0, W / 2 - (topY + endY) / 2), room = y => 2 * Math.sqrt(Math.max(0, 276 ** 2 - (Math.abs(y + shift - W / 2) + 6) ** 2));
  c.translate(0, shift);
  const line = (t, y, px, max, face = 'Montserrat', wt = 700) => { c.font = `${wt} ${px}px "${face}"`; const w = Math.min(max, room(y)), m = c.measureText(t).width; if (m > w) c.font = `${wt} ${px * w / m}px "${face}"`; c.fillText(t, W / 2, y); };
  if (S.biz.trim()) line(S.biz.trim(), 82, 40, 270, 'Playfair Display');
  // Warning triangle and heading
  c.font = '700 44px Montserrat'; const ww = c.measureText('WARNING').width, x0 = W / 2 - (ww + 56) / 2;
  c.beginPath(); c.moveTo(x0 + 22, 100); c.lineTo(x0 + 44, 139); c.lineTo(x0, 139); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#1d0f0a'; c.stroke();
  c.fillRect(x0 + 20, 113, 4, 13); c.fillRect(x0 + 20, 130, 4, 4);
  c.textAlign = 'left'; c.fillText('WARNING', x0 + 56, 139); c.textAlign = 'center';
  WARNING.forEach((t, i) => line(t, 184 + i * 34, 25, 530));
  c.fillRect(W / 2 - 150, 272, 300, 2);
  TIPS.forEach((t, i) => line(t, 306 + i * 30, 22, 530));
  const info = [S.scent, S.kind].map(t => t.trim()).filter(Boolean).join(' \u00b7 ');
  if (info) line(info, 414, 23, 490);
  if (S.weight.trim()) line(S.weight.trim(), 446, 24, 440);
  noteRows.forEach((t, i) => line(t, 478 + i * 25, 19, [410, 350, 270][i]));
  return k;
}

/** A frosted jar with the label wrapped around it. */
function jar(c, label, z) {
  const N = c.canvas.width, cx = N / 2, L = 290, R = 910, top = 285, bot = 1085, r = (R - L) / 2;
  const g = c.createLinearGradient(L, 0, R, 0);
  [[0, '#d9c3bd'], [.14, '#fffdfb'], [.5, '#fbf0ea'], [.82, '#efdcd4'], [1, '#bfa49c']].forEach(s => g.addColorStop(...s));
  c.fillStyle = 'rgba(90,15,50,.28)'; c.beginPath(); c.ellipse(cx + 14, bot + 8, r * 1.13, 42, 0, 0, 7); c.fill();
  c.fillStyle = g; c.beginPath(); c.moveTo(L, top); c.lineTo(L, bot - 40); c.bezierCurveTo(L, bot + 32, R, bot + 32, R, bot - 40); c.lineTo(R, top); c.fill();
  // lid
  const m = c.createLinearGradient(L, 0, R, 0);
  [[0, '#8a5716'], [.16, '#ffe9ad'], [.4, '#d99a35'], [.62, '#ffe3a0'], [.85, '#b9771f'], [1, '#6e430f']].forEach(s => m.addColorStop(...s));
  c.fillStyle = m; c.beginPath(); c.moveTo(L - 14, 165); c.lineTo(L - 14, 268); c.bezierCurveTo(L - 14, 304, R + 14, 304, R + 14, 268); c.lineTo(R + 14, 165); c.fill();
  c.fillStyle = '#f7d48a'; c.beginPath(); c.ellipse(cx, 165, r + 14, 27, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(80,40,10,.25)'; c.fillRect(L, 296, R - L, 5);
  // label: vertical slices around the cylinder, jar is about 3.4 in across
  const inch = 2 * r / 3.4, lh = z.h * inch, half = Math.min(z.w / 3.4, 1.45), mid = 685, y0 = mid - lh / 2;
  const W = label.width, x0 = Math.round(cx - r * Math.sin(half)), x1 = Math.round(cx + r * Math.sin(half));
  for (let x = x0; x < x1; x++) {
    const a = Math.asin(Math.max(-1, Math.min(1, (x - cx) / r))), b = Math.asin(Math.max(-1, Math.min(1, (x + 1 - cx) / r)));
    const sx = (a / half + 1) / 2 * W, sw = Math.max(.5, (b - a) / half / 2 * W), dip = 20 * Math.cos(a);
    c.drawImage(label, Math.min(Math.max(sx, 0), W - sw), 0, sw, label.height, x, y0 + dip, 1.4, lh);
  }
  const s = c.createLinearGradient(L, 0, R, 0);
  [[0, 'rgba(60,20,20,.35)'], [.12, 'rgba(255,255,255,.0)'], [.2, 'rgba(255,255,255,.16)'], [.27, 'rgba(255,255,255,0)'], [.8, 'rgba(60,20,20,0)'], [1, 'rgba(60,20,20,.38)']].forEach(q => s.addColorStop(...q));
  c.fillStyle = s; c.fillRect(L, 300, R - L, 745);
}

let turn = 0;
async function draw() {
  const me = ++turn, z = SIZES[S.size];
  try {
    const label = S.view === 'back' ? back() : await front();
    if (me !== turn) return;
    const cv = $('preview'), c = cv.getContext('2d'); c.clearRect(0, 0, 1200, 1200); c.imageSmoothingQuality = 'high';
    if (S.view === 'jar' && S.size !== 'tag') jar(c, label, z);
    else {
      const f = 1130 / Math.max(label.width, label.height), w = label.width * f, h = label.height * f;
      c.save(); c.shadowColor = 'rgba(80,10,45,.4)'; c.shadowBlur = 26; c.shadowOffsetY = 12; c.drawImage(label, (1200 - w) / 2, (1190 - h) / 2, w, h); c.restore();
    }
    $('note').textContent = S.view === 'back' ? 'Shown larger than real life. Prints as a 2" round for the bottom of the jar.'
      : S.view === 'jar' && S.size === 'tag' ? 'The gift tag ties on with ribbon, so it is shown flat.'
      : smallest < 4.5 ? 'Some words are getting tiny at this size. Try fewer words or a bigger label.'
      : `Shown larger than real life. Prints at ${z.w} x ${z.h} inches.`;
  } catch { $('note').textContent = 'The label art did not load. Check your connection and refresh the page.'; }
}

// ---- downloads -----------------------------------------------------------
const crc = b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; };
const blobOf = (k, type, q) => new Promise((ok, no) => k.toBlob(b => b ? ok(b) : no(Error('blob')), type, q));
/** PNG with its print size (300 DPI) written into the file. */
async function png(k) {
  const b = new Uint8Array(await (await blobOf(k, 'image/png')).arrayBuffer()), p = new Uint8Array(21), v = new DataView(p.buffer);
  v.setUint32(0, 9); p.set([112, 72, 89, 115], 4); v.setUint32(8, 11811); v.setUint32(12, 11811); p[16] = 1; v.setUint32(17, crc(p.subarray(4, 17)));
  return new Blob([b.subarray(0, 33), p, b.subarray(33)], { type: 'image/png' });
}
function grid(label, wIn, hIn) {                    // fill a US Letter page, 0.3" margins
  const k = sheet(8.5, 11), c = k.getContext('2d'), gap = .15, nx = Math.floor((7.9 + gap) / (wIn + gap)), ny = Math.floor((10.4 + gap) / (hIn + gap));
  c.fillStyle = '#fff'; c.fillRect(0, 0, k.width, k.height);
  const ox = (8.5 - nx * wIn - (nx - 1) * gap) / 2, oy = (11 - ny * hIn - (ny - 1) * gap) / 2;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) c.drawImage(label, Math.round((ox + i * (wIn + gap)) * DPI), Math.round((oy + j * (hIn + gap)) * DPI));
  return { k, n: nx * ny };
}
async function pdf(pages) {
  const enc = new TextEncoder(), out = [], at = []; let len = 0;
  const put = d => { const b = typeof d === 'string' ? enc.encode(d) : d; out.push(b); len += b.length; };
  const obj = (n, f) => { at[n] = len; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
  put('%PDF-1.4\n%\u00e2\u00e3\n');
  obj(1, () => put('<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None/Duplex/Simplex>>>>'));
  obj(2, () => put(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
  for (const [i, k] of pages.entries()) {
    const n = 3 + i * 3, j = new Uint8Array(await (await blobOf(k, 'image/jpeg', .95)).arrayBuffer()), draw = 'q 612 0 0 792 0 0 cm /I Do Q';
    obj(n, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents ${n + 1} 0 R/Resources<</XObject<</I ${n + 2} 0 R>>>>>>`));
    obj(n + 1, () => put(`<</Length ${draw.length}>>stream\n${draw}\nendstream`));
    obj(n + 2, () => { put(`<</Type/XObject/Subtype/Image/Width ${k.width}/Height ${k.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`); put(j); put('\nendstream'); });
  }
  const x = len, total = 3 + pages.length * 3;
  put(`xref\n0 ${total}\n0000000000 65535 f \n` + at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${total}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(out, { type: 'application/pdf' });
}
async function save(data, filename) {
  if (window.claude?.use) {
    const d = await window.claude.use('downloads'); if (!d) throw Error('Downloads are not available in this view.');
    return d.save({ filename, data });
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const fileName = tail => `${(S.line1 + ' ' + S.big).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'candle-label'}-${tail}`;
const button = (id, make) => $(id).addEventListener('click', async () => {
  const b = $(id), st = $('status'); b.disabled = true; st.textContent = 'Making your file\u2026';
  try { st.textContent = await make(); }
  catch (e) { st.textContent = `That download did not go through. ${e?.message === 'Downloads are not available in this view.' ? e.message : 'Please try again.'}`; }
  b.disabled = false;
});
button('pdf', async () => {
  const z = SIZES[S.size], a = grid(await front(), z.w, z.h), b = grid(back(), 2, 2);
  await save(await pdf([a.k, b.k]), fileName(`${S.size}-print-sheet.pdf`));
  return `Your PDF has ${a.n} labels on page 1 and ${b.n} safety labels on page 2. Print at 100% or \u201cActual size\u201d, and turn off two-sided printing.`;
});
button('png', async () => { await save(await png(await front()), fileName(`${S.size}-300dpi.png`)); return 'Your label is ready, 300 DPI with a clear background.'; });
button('backpng', async () => { await save(await png(back()), fileName('safety-label-300dpi.png')); return 'Your safety label is ready, 2" round at 300 DPI.'; });

// ---- controls ------------------------------------------------------------
$('tones').innerHTML = Object.keys(TONES).map(k => `<button type="button" id="tone-${k}" data-set="tone" data-v="${k}">${k}</button>`).join('');
$('styles').innerHTML = Object.entries(STYLES).map(([k, o]) => `<button type="button" id="style-${k}" data-set="style" data-v="${k}">${o.name.replace('&', '&amp;')}</button>`).join('');
$('colors').innerHTML = Object.entries(COLORS).map(([k, o]) => `<button type="button" id="color-${k}" data-set="color" data-v="${k}"><i style="background:${o.dot}"></i>${o.name.replace('&', '&amp;')}</button>`).join('');
$('sizes').innerHTML = Object.entries(SIZES).map(([k, o]) => `<button type="button" id="size-${k}" data-set="size" data-v="${k}">${o.name}</button>`).join('');
function sync() {
  for (const f of FIELDS) if ($(f).value !== S[f]) $(f).value = S[f];
  document.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-pressed', S[b.dataset.set] === b.dataset.v));
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', S.view === b.dataset.view));
  for (const k in COLORS) $('color-' + k).hidden = !STYLES[S.style].colors.includes(k);
  const z = SIZES[S.size];
  $('fit').textContent = S.size === 'tag' ? 'Ties on with ribbon, so it works with any jar.' : `Measure the flat part of your jar first. This label needs at least ${z.h + .5} inches from top to bottom, which leaves about 1/4 inch above and below.`;
  $('smallWrap').hidden = !SIZES[S.size].panel;     // on the round and fancy labels that spot holds the scent
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  draw();
}
function pickStyle(k) {                             // swap in the design's own wording unless the customer typed their own
  const all = [...Object.values(TONES).flat(), ...Object.values(STYLES).map(s => s.words).filter(Boolean)], o = STYLES[k], mine = !all.some(t => t[0] === S.line1 && t[1] === S.big), ribbon = all.some(t => t[2] === S.banner) ? null : S.banner;
  S.style = k; S.font = o.font; S.color = o.colors[0];
  if (!mine) { S.tone = o.tone; S.idea = o.idea ?? -1; if (o.words) [S.line1, S.big, S.banner] = o.words; else idea(); if (ribbon !== null) S.banner = ribbon; }
}
function idea() { [S.line1, S.big, S.banner] = TONES[S.tone][S.idea % TONES[S.tone].length]; }
$('form').addEventListener('submit', e => e.preventDefault());
$('form').addEventListener('input', e => { if (FIELDS.includes(e.target.id)) { S[e.target.id] = e.target.value; if (S.view === 'back' && e.target.closest('fieldset').querySelector('#line1')) S.view = 'front'; sync(); } });
$('another').addEventListener('click', () => { S.idea++; idea(); sync(); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-set],[data-view]'); if (!b) return;
  if (b.dataset.set === 'style') { if (b.dataset.v !== S.style) pickStyle(b.dataset.v); if (S.view === 'back') S.view = 'front'; }
  else if (b.dataset.view) S.view = b.dataset.view;
  else { S[b.dataset.set] = b.dataset.v; if (b.dataset.set === 'tone') { S.idea = 0; idea(); } if (S.view === 'back') S.view = 'front'; }
  sync();
});
window.claude?.hot?.snapshot?.(() => S);
const start = d => { adopt(d); sync(); };
start(window.claude?.hot?.data); window.claude?.hot?.ready?.(start);
Promise.all(['900 40px "Cinzel Decorative"', '400 40px Playball', '400 40px "Great Vibes"', '400 40px Lobster', '400 40px Yellowtail', '700 40px "Playfair Display"', '700 40px Cinzel', '700 40px Montserrat'].map(f => document.fonts.load(f))).then(draw, draw);
}
