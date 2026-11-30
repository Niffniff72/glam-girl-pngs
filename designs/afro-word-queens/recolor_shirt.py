"""Recolor the tee in a flat-lay mockup (e.g. mustard -> cream) and lay the real design back on top.

Steps: 1) fit the original design PNG onto the mockup's print (matches the afro silhouette),
2) build the whole-shirt silhouette, 3) recolor it keeping the fabric's light/shadow,
4) leave gold props (bangles) that cross the shirt edge untouched,
5) composite the real design, shaded by the fabric folds, with its exact alpha edge (no rim/outline).
Usage: python3 recolor_shirt.py <mockup.jpg> <design.png> <out.jpg> [R,G,B]
"""
import sys, cv2, numpy as np
from PIL import Image

mock_p, design_p, out_p = sys.argv[1:4]
target = np.array([int(c) for c in (sys.argv[4] if len(sys.argv) > 4 else "246,239,226").split(",")], np.float32)[::-1]
im = cv2.imread(mock_p); H, W = im.shape[:2]
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.int32)
h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
d = np.array(Image.open(design_p).convert("RGBA"))


def largest(m):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8)
    return lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])


def fill_holes(m):
    m = m.astype(np.uint8); ff = m.copy(); pad = np.zeros((m.shape[0] + 2, m.shape[1] + 2), np.uint8)
    cv2.floodFill(ff, pad, (0, 0), 1)
    return (m | (1 - ff)).astype(bool)


# 1) fit design: overlay the design's afro silhouette on the mockup's (max IoU over scale/offset)
dark_d = ((d[..., 3] > 128) & (d[..., :3].max(2) < 70)).astype(np.uint8)
cy0, cy1, cx0, cx1 = int(H * .12), int(H * .88), int(W * .15), int(W * .85)
dark_m = np.zeros((H, W), np.uint8); dark_m[cy0:cy1, cx0:cx1] = v[cy0:cy1, cx0:cx1] < 70
afro_m = largest(cv2.morphologyEx(dark_m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))).astype(np.uint8)
afro_d = largest(cv2.morphologyEx(dark_d, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))).astype(np.uint8)
ys, xs = np.nonzero(afro_m); mx0, my0, mx1 = xs.min(), ys.min(), xs.max()
ys, xs = np.nonzero(afro_d); dx0, dy0, dx1 = xs.min(), ys.min(), xs.max()
s0 = (mx1 - mx0) / (dx1 - dx0); best = (-1, None)
for sc in np.linspace(s0 * .94, s0 * 1.06, 25):
    for ox in range(-10, 11):
        for oy in range(-10, 11):
            M = np.float32([[sc, 0, mx0 - dx0 * sc + ox], [0, sc, my0 - dy0 * sc + oy]])
            w = cv2.warpAffine(afro_d, M, (W, H), flags=cv2.INTER_NEAREST)
            iou = (w & afro_m).sum() / max(1, (w | afro_m).sum())
            if iou > best[0]: best = (iou, M)
M = best[1]
art = cv2.warpAffine(cv2.cvtColor(d, cv2.COLOR_RGBA2BGRA), M, (W, H), flags=cv2.INTER_AREA if M[0, 0] < 1 else cv2.INTER_CUBIC)
art_a = art[..., 3:4].astype(np.float32) / 255.0
old_print = cv2.dilate(cv2.warpAffine((d[..., 3] > 10).astype(np.uint8), M, (W, H)), np.ones((7, 7), np.uint8)).astype(bool)

# 2) whole-shirt silhouette: dyed fabric + the old print area, holes filled
fabric = (h >= 8) & (h <= 28) & (s > 105) & (v > 50)
body = largest(cv2.morphologyEx(fabric.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)))
shirt = fill_holes(cv2.morphologyEx((body | old_print).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)))
shirt = largest(shirt)

# 3) props: paler-gold metal pieces whose shape continues outside the shirt (bangles) stay as they are
metal = (h >= 8) & (h <= 30) & (s < 165) & (s > 25) & (v > 70) & ~old_print
n, lab, st, _ = cv2.connectedComponentsWithStats(metal.astype(np.uint8), 8)
outside = ~cv2.erode(shirt.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
edge = shirt.astype(np.uint8) - cv2.erode(shirt.astype(np.uint8), np.ones((3, 3), np.uint8))
edge_band = cv2.dilate(edge, np.ones((11, 11), np.uint8)).astype(bool)
props = np.zeros((H, W), bool)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 150:
        comp = lab == i
        # bangles cross the edge; the shirt's own anti-aliased edge strip hugs it -> skip that
        if (comp & outside).sum() > 0.15 * comp.sum() and (comp & edge_band).sum() < 0.6 * comp.sum():
            props |= comp
props = cv2.dilate(props.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
# take in the anti-aliased mustard rim along the shirt's outer edge
rim = cv2.dilate(shirt.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & ~shirt & (h >= 5) & (h <= 32) & (s > 28)
rim_w = (np.clip((s - 28) / 55.0, 0, 1) * rim * ~(props & (v > 150) & (s > 95) & (s < 150))).astype(np.float32)   # partial: blend by how mustard it is
recolor = shirt & ~props
soft = recolor.astype(np.float32)[..., None]

# 4) recolor with the fabric's own light/shadow (reference = clean fabric only)
lum = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32)
clean = recolor & ~old_print & fabric
ref = np.percentile(lum[clean], 60)
# under the old print we have no fabric shading -> smooth it in from the surrounding fabric
lum_fill = lum.copy(); lum_fill[old_print] = 0
wgt = cv2.GaussianBlur((~old_print).astype(np.float32), (0, 0), 25)
lum_fill = np.where(old_print, cv2.GaussianBlur(lum_fill, (0, 0), 12) / np.maximum(cv2.GaussianBlur((~old_print).astype(np.float32), (0, 0), 12), 1e-3), lum)
shade = np.clip(lum_fill / ref, 0.35, 1.2) ** 1.35
warm = np.array([95, 118, 140], np.float32)                 # warm taupe in folds (BGR) - no grey/silver cast
k = np.clip((1 - shade) / 0.65, 0, 1)[..., None]
shade = shade[..., None]
cream = np.clip(target * shade * (1 - 0.35 * k) + warm * 0.35 * k, 0, 255)
out = im.astype(np.float32) * (1 - soft) + cream * soft

# edge pixels are part fabric, part background: swap only the fabric share of their colour
nb, labp, stp, _ = cv2.connectedComponentsWithStats(props.astype(np.uint8), 8)
bangles = props & (labp != 1 + np.argmax(stp[1:, cv2.CC_STAT_AREA])) if nb > 1 else props
bangles = cv2.dilate(bangles.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
band = cv2.dilate(recolor.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & ~recolor & ~bangles
fab_bgr = np.median(im[clean].astype(np.float32), axis=0)
s_fab = np.median(s[clean]); s_bg = np.median(s[~cv2.dilate(shirt.astype(np.uint8), np.ones((31, 31), np.uint8)).astype(bool)])
f = np.clip((s.astype(np.float32) - s_bg) / max(1, s_fab - s_bg), 0, 1) * band * ((h >= 5) & (h <= 32))
px_shade = np.clip(lum / np.median(lum[clean]), 0.3, 1.2)[..., None]
delta = (target * 0.97 - fab_bgr) * px_shade          # scaled by the pixel's own brightness (no blue cast in shadow)
out = np.clip(out + f[..., None] * delta, 0, 255)

# 5) real design on top, picking up the fabric folds (soft multiply), exact alpha edge
fold = np.clip(shade / np.median(shade[clean]), 0.75, 1.08)
out = out * (1 - art_a) + np.clip(art[..., :3].astype(np.float32) * fold, 0, 255) * art_a
cv2.imwrite(out_p, out.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
print("fit IoU", round(best[0], 3))
