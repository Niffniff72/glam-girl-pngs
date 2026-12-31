"""Remove the baked-in words from the label art and write one blank per colorway.
Usage: python3 designs/candle-label-generator/make_blank.py   (needs opencv-python-headless, pillow)
"""
from pathlib import Path
import cv2, numpy as np
from PIL import Image

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'assets' / 'label-generator'
OUT.mkdir(parents=True, exist_ok=True)
src = np.array(Image.open(HERE / 'you-make-life-sweeter-original.png').convert('RGBA'))
alpha = np.clip(src[..., 3].astype(float) / 250 * 255, 0, 255).astype(np.uint8)   # solid where art is solid
rgb = src[..., :3].astype(np.float32)
H, W = alpha.shape
yy, xx = np.mgrid[:H, :W]
ell = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
grow = lambda m, r: cv2.dilate(m.astype(np.uint8), ell(r)).astype(bool)


def blur(a, s):
    """Gaussian blur; very wide ones run at quarter size, which looks the same and is much faster."""
    if s < 30:
        return cv2.GaussianBlur(a, (0, 0), s)
    small = cv2.resize(a, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    return cv2.resize(cv2.GaussianBlur(small, (0, 0), s / 4), (W, H), interpolation=cv2.INTER_LINEAR)


def fill(img, hole, core, known, sigma, feather):
    """Replace `hole` with a smooth average of nearby `known` pixels, plus matching fine grain."""
    k = known.astype(np.float32)
    acc, wt = np.zeros_like(img), np.zeros((H, W), np.float32)
    for s, w in ((sigma, 1.0), (sigma * 3, 1e-3), (sigma * 8, 1e-6)):
        acc += w * blur(img * k[..., None], s)
        wt += w * blur(k, s)
    smooth = acc / np.maximum(wt, 1e-12)[..., None]
    smooth += np.random.default_rng(1).normal(0, .8, (H, W, 1))
    a = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), feather)
    a = np.where(core, 1, a * hole)[..., None]
    return img * (1 - a) + smooth * a


# --- 1. gold words on the chocolate panel ---------------------------------
gold = rgb[..., 1] > 62
# The big S touches the frame line, the rose and the flourish, so it is outlined by hand.
S = np.zeros((H, W), np.uint8)
cv2.fillPoly(S, [np.array([(123, 672), (123, 640), (150, 590), (230, 560), (270, 495), (465, 495), (465, 590),
                           (425, 640), (425, 740), (345, 829), (285, 832), (262, 829), (205, 818), (180, 784), (124, 720)])], 1)
S = S.astype(bool)


def reds(img):
    """Ribbon and rose pixels, shadows included: red with blue >= green (the chocolate has green > blue)."""
    b = cv2.GaussianBlur(img, (0, 0), 2.2)
    return (b[..., 2] - b[..., 1] > -2) & (b[..., 0] - b[..., 1] > 14)


ribbon = reds(rgb) & ((yy < 520) | (yy > 775))
ribbon = cv2.morphologyEx(ribbon.astype(np.uint8), cv2.MORPH_OPEN, ell(3))
n, lab, st, _ = cv2.connectedComponentsWithStats(ribbon)
ribbon = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 3000])
n, lab, stats, _ = cv2.connectedComponentsWithStats(gold.astype(np.uint8), connectivity=4)
text = np.zeros((H, W), bool)
top_line = np.zeros((H, W), bool)
sweeter = np.zeros((H, W), bool)
for i in range(1, n):
    x, y, w, h, area = stats[i]
    cy, cx = y + h / 2, x + w / 2
    line1 = x > 205 and x + w < 1045 and y > 352 and y + h < 545
    big = x > 120 and x + w < 1125 and y > 485 and y + h < 842 and h * w > 0 and cy < 720
    small = x > 390 and x + w < 850 and y > 872 and y + h < 928
    speck = area < 160 and 205 < x < 1045 and 380 < y < 780 and not ribbon[min(int(cy), H - 1), min(int(cx), W - 1)]
    speck |= area < 160 and 715 < y < 785 and (150 < x < 185 or 1070 < x < 1100)      # crumbs of the S and r
    if line1 or big or small or speck:
        text |= lab == i
        top_line |= (lab == i) & line1
        sweeter |= (lab == i) & (big and not line1 and area > 400)
text |= gold & S
# Keep the hand-lettered "Sweeter" as its own see-through layer.
sweeter = (sweeter | gold & S) & ~grow(top_line, 2)
n2, lab2, st2, _ = cv2.connectedComponentsWithStats(sweeter.astype(np.uint8))
sweeter = np.isin(lab2, [i for i in range(1, n2) if st2[i, 4] > 400])
a = np.clip(cv2.GaussianBlur(grow(sweeter, 1).astype(np.float32), (0, 0), .9), 0, 1) * 255
Image.fromarray(np.dstack([rgb.astype(np.uint8), a.astype(np.uint8)])).save(OUT / 'word-sweeter.webp', quality=93, method=6, exact=True)

solid = gold & ~text
keep = grow(solid, 3) & ~(S & text) | grow(solid, 9) & ~grow(text, 11) | grow(ribbon, 2) & ~grow(text, 2)
near = grow(text, 40)
known = ~keep & ~near & (alpha > 250) & (rgb.max(2) < 95) & (yy > 350) & (yy < 940)
hole = near & ~keep
out = fill(rgb, hole, grow(text, 9) & hole, known & ~grow(ribbon, 14), 90, 8)

# The S swash covered part of the thin left frame line: mirror it from the right side.
m = out[:, ::-1]
m = np.roll(m, 1251 - (W - 1), axis=1)                     # mirror about x = 625.5
patch = np.zeros((H, W), np.float32)
patch[676:790, 104:140] = 1
patch *= (cv2.GaussianBlur(m[..., 1], (0, 0), 1) > 45)
patch *= ~grow((rgb[..., 1] > 45) & (rgb[..., 1] > rgb[..., 0] * .72) & (yy > 755), 2)   # not over the leaf
patch = cv2.GaussianBlur(patch, (0, 0), .8)[..., None]
out = out * (1 - patch) + m * patch

# --- 2. brown script on the gold ribbon -----------------------------------
box = (xx > 388) & (xx < 856) & (yy > 958) & (yy < 1080)
dark = box & (rgb[..., 0] < 178)
n, lab, st, _ = cv2.connectedComponentsWithStats(dark.astype(np.uint8))
rim = np.isin(lab, [i for i in range(1, n) if st[i, 1] + st[i, 3] >= 1079 or st[i, 1] <= 959 or st[i, 0] <= 389 or st[i, 0] + st[i, 2] >= 855])
word = grow(dark & ~rim, 6) & box & ~grow(rim, 2)
out = fill(out, word, word, box & ~word & ~grow(rim, 5) & (rgb[..., 0] > 178), 12, 1)

blank = np.clip(out, 0, 255).astype(np.uint8)

# --- 3. colorways ----------------------------------------------------------
hsv = cv2.cvtColor(blank, cv2.COLOR_RGB2HSV).astype(np.float32)
hue, sat, val = hsv[..., 0], hsv[..., 1], hsv[..., 2]
red = reds(blank.astype(np.float32)).astype(np.uint8)
red = cv2.morphologyEx(red, cv2.MORPH_CLOSE, ell(4))
n, lab, st, _ = cv2.connectedComponentsWithStats(red)
greenish = (hue > 8) & (hue < 60) & (val > 70) & (sat > 60)
red = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 350]) & ~greenish & ~((val < 45) & (yy > 380) & (yy < 800)) & (alpha > 200)
stone = ((xx - 626) / 88) ** 2 + ((yy - 215) / 92) ** 2 < 1
panel = (val < 92) & (sat > 60) & ~red & (alpha > 250) & (hue < 22)
soft = lambda m, s=1.0: cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)[..., None]


def recolor(ribbon=None, panel_to=None, gem=True):
    img = blank.astype(np.float32)
    if ribbon:
        h, smul, vmul, vadd = ribbon
        t = hsv.copy()
        t[..., 0], t[..., 1] = h, np.clip(sat * smul, 0, 255)
        t[..., 2] = np.clip(val * vmul + vadd * np.sqrt(val / 255), 0, 255)
        c = cv2.cvtColor(t.astype(np.uint8), cv2.COLOR_HSV2RGB).astype(np.float32)
        a = soft(red & (gem | ~stone))
        img = img * (1 - a) + c * a
    if panel_to is not None:
        shade = np.clip(val / 50, .0, 1.25)[..., None]
        a = soft(panel, .8)
        img = img * (1 - a) + np.array(panel_to, np.float32) * shade * a
    return np.clip(img, 0, 255).astype(np.uint8)


ways = {
    'chocolate': blank,
    'blush': recolor((174, .48, 1.15, 95)),
    'hotpink': recolor((168, .92, 1.35, 30), (19, 15, 18)),
}
for name, img in ways.items():
    Image.fromarray(np.dstack([img, alpha])).save(OUT / f'sweeter-{name}.webp', quality=93, method=6)
    print(name, (OUT / f'sweeter-{name}.webp').stat().st_size // 1024, 'KB')
