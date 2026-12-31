"""Tidy the wordless bear art and save the bear and the swoosh as see-through layers.
Usage: python3 designs/candle-label-generator/make_bear.py   (needs opencv-python-headless, pillow)
"""
from pathlib import Path
import cv2, numpy as np
from PIL import Image

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'assets' / 'label-generator'
im = Image.open(HERE / 'prayed-up-bear-no-words.png').convert('RGBA')
px = np.array(im).astype(np.float32)
rgb, alpha = px[..., :3], px[..., 3]
H, W = alpha.shape
yy, xx = np.mgrid[:H, :W]

# 1. "Holy Bible" went missing from the book with the other words: bring it back from the first version.
old = np.array(Image.open(HERE / 'prayed-up-bear-original.png').convert('RGB').resize((W, H), Image.LANCZOS)).astype(np.float32)
m = np.zeros((H, W), np.float32)
m[640:716, 240:322] = 1
m = cv2.GaussianBlur(m, (0, 0), 2)[..., None]
rgb = rgb * (1 - m) + old * m

# 2. White fringe left of the bow, under the ear.
sat = rgb.max(2) - rgb.min(2)
edge = cv2.dilate((alpha < 128).astype(np.uint8), np.ones((15, 15))) > 0
fringe = edge & (sat < 75) & (rgb.min(2) > 105) & (xx < 100) & (yy > 280) & (yy < 440)
alpha = np.where(cv2.dilate(fringe.astype(np.uint8), np.ones((2, 2))) > 0, 0, alpha)

# 3. Pinholes and gaps that should be dark shadow (hairline, sleeve). The hoop earring stays open.
n, lab, st, _ = cv2.connectedComponentsWithStats((alpha < 200).astype(np.uint8), connectivity=4)
for i in range(1, n):
    x, y, w, h, area = st[i]
    hoop = 480 < x + w / 2 < 525 and 395 < y + h / 2 < 475
    if area < 900 and not hoop and x + w < 560 and y + h < 1000:
        hole = cv2.dilate((lab == i).astype(np.uint8), np.ones((3, 3))).astype(np.float32)
        soft = cv2.GaussianBlur(hole, (0, 0), .7)[..., None] * (alpha < 255)[..., None]
        dark = np.array([30, 14, 10] if y < 520 else [22, 20, 22], np.float32)
        rgb = np.where((lab == i)[..., None], dark, rgb * (1 - soft) + dark * soft)
        alpha = np.where(hole > 0, 255, alpha)


def save(name, x0, y0, x1, y1):
    out = np.dstack([rgb, alpha])[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
    # drop loose crumbs
    n, lab, st, _ = cv2.connectedComponentsWithStats((out[..., 3] > 20).astype(np.uint8))
    out[..., 3] = np.where(np.isin(lab, [i for i in range(1, n) if st[i, 4] > 400]), out[..., 3], 0)
    Image.fromarray(out).save(OUT / name, quality=95, method=6)
    print(name, (x1 - x0, y1 - y0), (OUT / name).stat().st_size // 1024, 'KB')


save('bear.webp', 0, 190, 545, 995)
save('bear-swoosh.webp', 200, 1045, 765, 1184)
