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
const COLORS = {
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
  line1: 'You Make Life', big: 'Sweeter', banner: 'Just for You', small: 'A Candle Gift', font: 'Lobster',
  scent: 'Vanilla Cashmere', weight: 'Net Wt 8 oz (227 g)', kind: 'Hand-poured soy candle', biz: '', allergens: '',
  tone: 'Romantic', idea: 0, color: 'chocolate', size: 'fancy', view: 'front',
};
const KEY = 'glam-label-v1';
const adopt = o => { if (o) for (const k in S) if (typeof o[k] === typeof S[k]) S[k] = o[k];
  if (!TONES[S.tone]) S.tone = 'Romantic'; if (!COLORS[S.color]) S.color = 'chocolate'; if (!SIZES[S.size]) S.size = 'fancy'; };
try { adopt(JSON.parse(localStorage.getItem(KEY))); } catch {}

const art = {};
const loadArt = k => art[k] ||= new Promise((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('art')); i.src = `assets/label-generator/sweeter-${k}.webp`;
});

let smallest;                                       // smallest text on the label, in points
const GOLD = [[0, '#fff3c4'], [.35, '#f6cf7a'], [.6, '#d99a35'], [1, '#ffe3a0']];
const CREAM = [[0, '#fffaf2'], [.45, '#fbe3c8'], [.75, '#e9bd8f'], [1, '#fff0d8']];

/** Draw text centered in a box, shrinking it until it fits. Two lines are used when that reads bigger. */
function fitText(c, text, { x, y, w, h, font, weight = 400, max = 400, look, lines = 1, arc = 0, track = 0 }) {
  text = text.trim(); if (!text) return;
  const face = px => `${weight} ${px}px "${font}"`;
  c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  if ('letterSpacing' in c) c.letterSpacing = track * 100 + 'px';
  c.font = face(100);
  const box = t => { const m = c.measureText(t); return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight }; };
  const layout = rows => {
    const b = rows.map(box), gap = 12;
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
    const b = best.b[n], x0 = x + (w - b.w * best.k) / 2 + b.l * best.k, base = top + b.a * best.k;
    const glyphs = arc ? [...row].map((ch, i) => [ch, c.measureText([...row].slice(0, i).join('')).width]) : [[row, 0]];
    const each = f => glyphs.forEach(([ch, dx]) => {
      if (!arc) return f(ch, x0, base);
      const mid = x0 + dx + c.measureText(ch).width / 2, u = (mid - x - w / 2) / (w / 2);
      c.save(); c.translate(mid, base + arc * u * u); c.rotate(Math.atan(2 * arc * u / (w / 2)));
      f(ch, x0 + dx - mid, 0); c.restore();
    });
    if (look === 'ink') { c.fillStyle = c.strokeStyle = '#3b1408'; c.lineWidth = px * .012; each((t, a, b) => { c.fillText(t, a, b); c.strokeText(t, a, b); }); }
    else if (look === 'flat') { c.fillStyle = '#f3cd84'; each((t, a, b) => c.fillText(t, a, b)); }
    else {
      const cream = look === 'cream', y0 = arc ? -b.a * best.k : top, y1 = arc ? b.d * best.k : top + (b.a + b.d) * best.k;
      const g = c.createLinearGradient(0, y0, 0, y1); for (const s of cream ? CREAM : GOLD) g.addColorStop(...s);
      const scale = c.getTransform().a;
      c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 9 * scale; c.shadowOffsetX = 3 * scale; c.shadowOffsetY = 6 * scale;
      c.strokeStyle = '#7a4710'; c.lineWidth = px * (cream ? .055 : .045); each((t, a, b) => c.strokeText(t, a, b)); c.restore();
      c.strokeStyle = cream ? '#eab552' : '#ffe9ad'; c.lineWidth = px * (cream ? .034 : .018); each((t, a, b) => c.strokeText(t, a, b));
      c.fillStyle = g; each((t, a, b) => c.fillText(t, a, b));
    }
    top += (b.a + b.d + best.gap) * best.k;
  });
  c.restore();
}

/** The bow-and-roses art with the customer's words, in a square of side `side` at x, y. */
function drawArt(c, img, x, y, side, panel) {
  c.save(); c.translate(x, y); c.scale(side / ART, side / ART);
  c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, ART, ART);
  const has1 = S.line1.trim(), script = S.font, wt = script === 'Playfair Display' ? 700 : 400;
  fitText(c, S.line1, { x: 235, y: 377, w: 782, h: 100, font: 'Playfair Display', weight: 700, max: 122, look: 'gold', arc: 20 });
  fitText(c, S.big, { x: 172, y: has1 ? 510 : 400, w: 906, h: has1 ? 198 : 306, font: script, weight: wt, max: 330, look: 'cream', lines: 2 });
  if (panel) fitText(c, S.small, { x: 392, y: 876, w: 470, h: 42, font: 'Cinzel', weight: 700, max: 44, look: 'flat', track: .06 });
  else {
    const both = S.weight.trim();
    fitText(c, S.scent, { x: 382, y: both ? 865 : 876, w: 490, h: both ? 35 : 42, font: 'Cinzel', weight: 700, max: 44, look: 'flat', track: .06 });
    fitText(c, S.weight, { x: 440, y: S.scent.trim() ? 908 : 882, w: 374, h: 29, font: 'Montserrat', weight: 700, max: 30, look: 'flat' });
  }
  fitText(c, S.banner, { x: 402, y: 976, w: 446, h: 84, font: script, weight: wt, max: 92, look: 'ink' });
  c.restore();
}

function goldLine(c, path, w) {
  const g = c.createLinearGradient(0, 0, c.canvas.width, c.canvas.height);
  ['#ffe9ad', '#b9771f', '#ffe3a0', '#a5651a', '#ffdf94'].forEach((k, i) => g.addColorStop(i / 4, k));
  c.strokeStyle = g; c.lineWidth = w; c.stroke(path);
}
const rounded = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const circle = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); return p; };
const sheet = (w, h) => { const k = document.createElement('canvas'); k.width = Math.round(w * DPI); k.height = Math.round(h * DPI); return k; };

async function front() {
  const z = SIZES[S.size], img = await loadArt(S.color), k = sheet(z.w, z.h), c = k.getContext('2d'), W = k.width, H = k.height;
  smallest = 99;
  if (S.size === 'fancy') { drawArt(c, img, 0, 0, W, false); return k; }
  const [hi, lo] = COLORS[S.color].panel, g = c.createRadialGradient(W / 2, H * .45, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
  g.addColorStop(0, hi); g.addColorStop(1, lo);
  const round = S.size === 'round', body = round ? circle(W / 2, H / 2, W / 2) : rounded(0, 0, W, H, 45);
  c.fillStyle = g; c.fill(body);
  goldLine(c, round ? circle(W / 2, H / 2, W / 2 - 16) : rounded(18, 18, W - 36, H - 36, 32), 9);
  goldLine(c, round ? circle(W / 2, H / 2, W / 2 - 28) : rounded(33, 33, W - 66, H - 66, 22), 2.5);
  if (round) { const s = W * .8; drawArt(c, img, (W - s) / 2, (H - s) / 2, s, false); return k; }
  const [ax, ay, as] = z.art.map(v => v * DPI); drawArt(c, img, ax, ay, as, true);
  const [x, y, w, h] = z.panel.map(v => v * DPI);
  const rows = [
    [S.scent, .30, { font: 'Playfair Display', weight: 700, max: 74, look: 'gold', lines: 2 }],
    [S.kind, .19, { font: 'Montserrat', weight: 700, max: 30, look: 'flat', lines: 2 }],
    [S.weight, .16, { font: 'Montserrat', weight: 700, max: 32, look: 'flat' }],
    [S.biz, .20, { font: S.font, max: 56, look: 'cream', lines: 2, weight: S.font === 'Playfair Display' ? 700 : 400 }],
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
  const line = (t, y, px, w, face = 'Montserrat', wt = 700) => { c.font = `${wt} ${px}px "${face}"`; const m = c.measureText(t).width; if (m > w) c.font = `${wt} ${px * w / m}px "${face}"`; c.fillText(t, W / 2, y); };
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
  if (S.allergens.trim()) {
    const words = S.allergens.trim().split(/\s+/), rows = ['', '', '']; let r = 0;
    c.font = '700 19px Montserrat';
    for (const w of words) { const t = (rows[r] + ' ' + w).trim(); if (rows[r] && r < 2 && c.measureText(t).width > [410, 350, 270][r]) rows[++r] = w; else rows[r] = t; }
    rows.forEach((t, i) => t && line(t, 478 + i * 25, 19, [410, 350, 270][i]));
  }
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
  obj(1, () => put('<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>'));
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
  return `Your PDF has ${a.n} labels on page 1 and ${b.n} safety labels on page 2. Print at 100% or \u201cActual size\u201d.`;
});
button('png', async () => { await save(await png(await front()), fileName(`${S.size}-300dpi.png`)); return 'Your label is ready, 300 DPI with a clear background.'; });
button('backpng', async () => { await save(await png(back()), fileName('safety-label-300dpi.png')); return 'Your safety label is ready, 2" round at 300 DPI.'; });

// ---- controls ------------------------------------------------------------
$('tones').innerHTML = Object.keys(TONES).map(k => `<button type="button" id="tone-${k}" data-set="tone" data-v="${k}">${k}</button>`).join('');
$('colors').innerHTML = Object.entries(COLORS).map(([k, o]) => `<button type="button" id="color-${k}" data-set="color" data-v="${k}"><i style="background:${o.dot}"></i>${o.name.replace('&', '&amp;')}</button>`).join('');
$('sizes').innerHTML = Object.entries(SIZES).map(([k, o]) => `<button type="button" id="size-${k}" data-set="size" data-v="${k}">${o.name}</button>`).join('');
function sync() {
  for (const f of FIELDS) if ($(f).value !== S[f]) $(f).value = S[f];
  document.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-pressed', S[b.dataset.set] === b.dataset.v));
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', S.view === b.dataset.view));
  $('smallWrap').hidden = !SIZES[S.size].panel;     // on the round and fancy labels that spot holds the scent
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  draw();
}
function idea() { [S.line1, S.big, S.banner] = TONES[S.tone][S.idea % TONES[S.tone].length]; }
$('form').addEventListener('submit', e => e.preventDefault());
$('form').addEventListener('input', e => { if (FIELDS.includes(e.target.id)) { S[e.target.id] = e.target.value; if (S.view === 'back' && e.target.closest('fieldset').querySelector('#line1')) S.view = 'front'; sync(); } });
$('another').addEventListener('click', () => { S.idea++; idea(); sync(); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-set],[data-view]'); if (!b) return;
  if (b.dataset.view) S.view = b.dataset.view;
  else { S[b.dataset.set] = b.dataset.v; if (b.dataset.set === 'tone') { S.idea = 0; idea(); } if (S.view === 'back') S.view = 'front'; }
  sync();
});
window.claude?.hot?.snapshot?.(() => S);
const start = d => { adopt(d); sync(); };
start(window.claude?.hot?.data); window.claude?.hot?.ready?.(start);
Promise.all(['400 40px "Great Vibes"', '400 40px Lobster', '400 40px Yellowtail', '700 40px "Playfair Display"', '700 40px Cinzel', '700 40px Montserrat'].map(f => document.fonts.load(f))).then(draw, draw);
}
