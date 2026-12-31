// Builds the Valentine's candle label kit from the label generator's own drawing code.
// Run from the repo root: node designs/valentine-label-kit/build.cjs <output folder>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.resolve(process.argv[2] || 'kit-out');
const DESIGNS = [
  ['roses', '1-bow-and-roses', 'chocolate'], ['bear', '2-sassy-bear', 'black'], ['loved', '3-so-loved', 'softpink'],
  ['soul', '4-sweet-soul', 'softpink'], ['honey', '5-sweet-as-honey', 'ivory'], ['berry', '6-berry-blessed', 'softpink'],
];
const KIT = `
let kitLook = 'bubblegold';
const BLANK = '\\u200b';                             // keeps the ribbon or tab but prints no words
function card(c, x, y, w, h, rows, foot) {           // light write-on card with pen lines
  const p = rounded(x, y, w, h, 24); c.fillStyle = '#fffdf8'; c.fill(p); goldLine(c, p, 5);
  c.fillStyle = '#5a3010'; c.textAlign = 'left'; const top = y + 6, bot = y + h - (foot ? 40 : 14), step = (bot - top) / rows.length;
  rows.forEach((t, i) => { const base = top + step * (i + 1) - 14; c.font = '700 24px Montserrat'; const inline = w > 350, tw = inline ? c.measureText(t).width + 14 : 0;
    c.fillText(t, x + 24, inline ? base : base - step + 44); c.fillRect(x + 24 + tw, base + 3, w - 48 - tw, 2.5); });
  if (foot) { c.textAlign = 'center'; c.font = '700 19px Montserrat'; c.fillText(foot, x + w / 2, y + h - 18); }
}
async function piece(style, color, kind) {
  const o = STYLES[style], girl = !!o.art, name = kind === 'name';
  Object.assign(S, { style, color, font: o.font, small: 'A Candle Gift', scent: '', weight: '', kind: '', biz: '', allergens: '', view: 'front', size: kind === 'wide' || kind === 'tag' ? kind : 'fancy' });
  if (o.words) [S.line1, S.big, S.banner] = o.words; else { S.tone = o.tone; S.idea = o.idea; idea(); }
  if (S.size === 'fancy') { if (girl) S.scent = BLANK; else S.banner = BLANK; }
  if (name) { if (girl) { S.line1 = 'Happy Valentine\\u2019s Day'; S.big = ''; S.banner = 'Just for You'; } else { S.line1 = 'Be My'; S.big = style === 'bear' ? 'Sweet Valentine' : 'Valentine'; } }
  kitLook = name ? 'bubblepink' : 'bubblegold';
  const k = await front(), c = k.getContext('2d'); c.globalCompositeOperation = 'source-over';
  if (name && girl) {                                // the name goes on a white card where the big words would be
    const f = 900 / 1684, W0 = o.textTop || o.top + 45, room = 1346 - W0, y0 = W0 + Math.min(150, room * .34) + 16;
    c.save(); c.scale(f, f); c.translate(42, -6); const p = rounded(250, y0, 1100, 1350 - y0, 40); c.fillStyle = '#fffdf8'; c.fill(p); goldLine(c, p, 8); c.restore();
  }
  if (kind === 'wide') card(c, 712, 96, 288, 558, ['Scent', 'Net Wt', 'Made by']);
  if (kind === 'tag') card(c, 66, 706, 468, 282, ['To', 'From'], 'Remove tag before lighting.');
  return k;
}
function safety() {
  Object.assign(S, { scent: '', kind: '', biz: '', allergens: '', weight: BLANK });
  const k = back(), c = k.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#1d0f0a'; c.font = '700 23px Montserrat'; c.textAlign = 'left';
  for (const [t, y, x0, x1] of [['Scent', 432, 90, 510], ['Net Wt', 488, 118, 482]]) { c.fillText(t, x0, y); const w = c.measureText(t).width + 12; c.fillRect(x0 + w, y + 3, x1 - x0 - w, 2.5); }
  return k;
}
const b64 = async b => { const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
window.kit = {
  ready: () => Promise.all([...document.fonts].map(f => f.load())),
  async design(style, color) {
    const r = { png: {} }, pages = [];
    for (const kind of ['label', 'name', 'wide', 'tag']) { const k = await piece(style, color, kind), z = SIZES[S.size]; r.png[kind] = await b64(await png(k)); pages.push(grid(k, z.w, z.h).k); }
    r.pdf = await b64(await pdf(pages)); return r;
  },
  async safety() { const k = safety(); return { png: await b64(await png(k)), pdf: await b64(await pdf([grid(k, 2, 2).k])) }; },
};
}`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
(async () => {
  fs.mkdirSync(path.join(OUT, 'png'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'pdf'), { recursive: true });
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/kit/') ? path.join(OUT, 'png', path.basename(u)) : path.join(ROOT, u);
    if (!(f.startsWith(ROOT) || f.startsWith(OUT)) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    let d = fs.readFileSync(f);
    if (f.endsWith('label-generator.js')) {
      let s = d.toString().trimEnd(); if (!s.endsWith('}')) throw Error('unexpected generator file');
      const a = 'S.weight.trim() ? 450'; if (s.split(a).length !== 2) throw Error('safety label layout changed');
      const g = "look: 'bubblegold' }"; if (s.split(g).length !== 2) throw Error('plaque layout changed');
      d = s.slice(0, -1).replace(a, 'S.weight.trim() ? 500').replace(g, 'look: kitLook }') + KIT;
    }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d);
  }).listen(0, '127.0.0.1');
  await new Promise(ok => srv.on('listening', ok));
  const b = await chromium.launch(), w = (f, s) => fs.writeFileSync(path.join(OUT, f), Buffer.from(s, 'base64'));
  const open = async () => { const p = await b.newPage(); p.on('pageerror', e => { console.error(e); process.exitCode = 1; }); await p.goto(`http://127.0.0.1:${srv.address().port}/candle-labels.html`); await p.evaluate(() => kit.ready()); return p; };
  await Promise.all([0, 1, 2].map(async n => {
    const p = await open();
    for (const [style, file, color] of DESIGNS.filter((_, i) => i % 3 === n)) {
      const r = await p.evaluate(([s, c]) => kit.design(s, c), [style, color]);
      w(`pdf/${file}.pdf`, r.pdf); for (const k in r.png) w(`png/${file}-${k}.png`, r.png[k]);
    }
    if (n === 0) { const r = await p.evaluate(() => kit.safety()); w('pdf/7-safety-labels.pdf', r.pdf); w('png/7-safety-label.png', r.png); }
  }));
  // Guide and listing photos
  const doc = async (file, size, run) => { const p = await b.newPage({ viewport: size, deviceScaleFactor: 2 }); p.on('pageerror', e => { console.error(e); process.exitCode = 1; }); await p.goto(`http://127.0.0.1:${srv.address().port}/designs/valentine-label-kit/${file}`); await p.evaluate(() => Promise.all([...document.fonts].map(f => f.load()))); await p.waitForLoadState('networkidle'); await run(p); };
  await Promise.all([
    doc('guide.html', { width: 816, height: 1056 }, p => p.pdf({ path: path.join(OUT, 'pdf/START-HERE-guide.pdf'), width: '8.5in', height: '11in', printBackground: true })),
    ...['cover', 'inside'].map(n => doc(`photo-${n}.html`, { width: 1000, height: 1000 }, async p => { await p.evaluate(() => Promise.all([...document.images].map(i => i.decode()))); await p.setViewportSize({ width: 1000, height: 1000 }); fs.writeFileSync(path.join(OUT, `listing-photo-${n}.png`), await p.screenshot()); })),
  ]);
  await b.close(); srv.close();
})();
