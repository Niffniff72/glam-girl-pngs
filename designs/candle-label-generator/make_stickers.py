"""Cut each sticker design out of its white background and clear the words off its gold ribbon.
The character and big lettering are left exactly as drawn.
Usage: python3 designs/candle-label-generator/make_stickers.py   (needs opencv-python-headless, pillow)
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2, numpy as np
from PIL import Image

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'assets' / 'label-generator'
# where the ribbon words sit: left, top, right, bottom
RIBBON = {'so-loved': (528, 1378, 1124, 1490), 'sweet-soul': (538, 1398, 1084, 1500),
          'sweet-as-honey': (542, 1362, 1096, 1474), 'berry-blessed': (482, 1342, 1172, 1470)}
ell = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))


def run(item):
    name, (x0, y0, x1, y1) = item
    img = np.array(Image.open(HERE / 'stickers' / f'{name}.webp').convert('RGB')).astype(np.float32)
    H, W = img.shape[:2]
    # ribbon words: dark strokes that do not touch the edge of the box
    box = img[y0:y1, x0:x1]
    dark = (box[..., 2] < 88) & (box[..., 0] < 172)
    n, lab, st, _ = cv2.connectedComponentsWithStats(dark.astype(np.uint8))
    h, w = dark.shape
    word = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 12 and st[i, 1] > 0 and st[i, 1] + st[i, 3] < h and st[i, 2] < 5 * st[i, 3]
                         and not (st[i, 1] + st[i, 3] < 26 and st[i, 4] < 150)])   # skip ribbon edges and crumbs of the big letters
    hole = cv2.dilate(word.astype(np.uint8), ell(7)).astype(bool)
    known = (~hole & ~cv2.dilate((dark & ~word).astype(np.uint8), ell(4)).astype(bool) & (box[..., 2] < 205)).astype(np.float32)
    acc, wt = 0, 0
    for s, k in ((9, 1), (25, 1e-3), (60, 1e-6)):
        acc = acc + k * cv2.GaussianBlur(box * known[..., None], (0, 0), s * 1.6, sigmaY=s * .6)
        wt = wt + k * cv2.GaussianBlur(known, (0, 0), s * 1.6, sigmaY=s * .6)
    smooth = acc / np.maximum(wt, 1e-12)[..., None] + np.random.default_rng(1).normal(0, 1.5, (h, w, 1))
    a = np.maximum(cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 1.5), hole)[..., None]
    img[y0:y1, x0:x1] = box * (1 - a) + smooth * a
    # cut-out: everything colored or dark, holes filled; the white sticker edge is drawn by the generator
    b = cv2.GaussianBlur(img, (0, 0), 1)
    solid = ((b.max(2) - b.min(2) > 26) | (b.max(2) < 150)).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, ell(6))
    cnt, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    m = np.zeros((H, W), np.uint8)
    cv2.drawContours(m, [c for c in cnt if cv2.contourArea(c) > 60], -1, 1, -1)
    alpha = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1) * 255
    Image.fromarray(np.dstack([img.clip(0, 255), alpha]).astype(np.uint8)).save(OUT / f'{name}.webp', quality=90, method=5)
    ys, xs = np.where(m)
    return name, xs.min(), ys.min(), xs.max(), ys.max(), (OUT / f'{name}.webp').stat().st_size // 1024


for r in ThreadPoolExecutor(4).map(run, RIBBON.items()):
    print(*r)

SCRAPS = {'sweet-as-honey': (788, 350, 828, 398)}   # leftover squiggles by the honey dipper
# Wordless versions, for labels with the customer's own wording: drop loose specks and save.
for name, out in {'so-loved': 'so-loved-girl', 'sweet-soul': 'sweet-soul-girl', 'sweet-as-honey': 'sweet-as-honey-girl', 'berry-blessed': 'berry-blessed-girl'}.items():
    px = np.array(Image.open(HERE / 'stickers' / f'{name}-no-words.png').convert('RGBA'))
    n, lab, st, mid = cv2.connectedComponentsWithStats((px[..., 3] > 12).astype(np.uint8))
    l, t, rt, b = SCRAPS.get(name, (0, 0, 0, 0))
    keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] >= 45 and not (l < mid[i][0] < rt and t < mid[i][1] < b)])
    print(out, px.shape, 'clear', round(float((px[..., 3] < 12).mean()), 2), 'removed', n - 1 - len(np.unique(lab[keep])), 'specks')
    px[..., 3] = np.where(keep, px[..., 3], 0)
    px[px[..., 3] == 0] = 0
    Image.fromarray(px).save(OUT / f'{out}.webp', quality=93, method=5)
    Image.fromarray(px).save(HERE / 'stickers' / f'{name}-no-words-clean.png', dpi=(300, 300), optimize=True)
