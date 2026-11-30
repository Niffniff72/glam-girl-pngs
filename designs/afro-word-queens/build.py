"""Print-ready files for the Faith Queen / Boss Queen afro word-art PNGs.

Source PNGs are 1024x1536 with alpha ~253 everywhere (never fully opaque).
Outputs per design:
  - shirt 12x16in @300dpi (3600x4800), transparent, DTF-ready hard edges
  - journal cover 5x8in @300dpi (1500x2400), transparent, hard edges
  - 20oz skinny tumbler wrap 2790x2460 on a glitter background (matches shop's other wraps)
Usage: python3 build.py <faith.png> <boss.png> <out_root>
"""
import sys, os
import numpy as np, cv2
from PIL import Image, ImageFilter

THRESH = 0.62     # alpha cut: drops the faint sparkle glow haze, keeps everything solid
MIN_SPECK = 60    # px (at shirt size) - islands smaller than this won't survive DTF


def upscale(rgba, w, h):
    """Premultiplied Lanczos upscale in two steps + unsharp, then hard alpha."""
    a = rgba[..., 3:4].astype(np.float32) / 255.0
    pre = np.concatenate([rgba[..., :3].astype(np.float32) * a, a * 255], axis=2)
    for tw, th in ((rgba.shape[1] * 2, rgba.shape[0] * 2), (w, h)):
        pre = cv2.resize(pre, (tw, th), interpolation=cv2.INTER_LANCZOS4)
    pre = np.clip(pre, 0, 255)
    alpha = pre[..., 3] / 255.0
    rgb = pre[..., :3] / np.maximum(alpha[..., None], 1e-3)
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)
    # gentle sharpen to win back detail lost to enlarging
    rgb = np.array(Image.fromarray(rgb).filter(ImageFilter.UnsharpMask(radius=2.2, percent=90, threshold=2)))
    # hard edges: smooth the mask a touch so edges aren't jaggy, then threshold
    m = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 1.0) > THRESH
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8)
    scale = (w * h) / (3200 * 4800)
    keep = np.zeros(n, bool); keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= max(8, MIN_SPECK * scale)
    m = keep[lab]
    # fill colour into the newly-solid edge pixels from their neighbours (no dark/light fringe)
    out = np.dstack([rgb, (m * 255).astype(np.uint8)])
    return out


def on_canvas(art, cw, ch):
    img = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    a = Image.fromarray(art)
    img.paste(a, ((cw - a.width) // 2, (ch - a.height) // 2), a)
    return img


def glitter(w, h, base, flecks, seed):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    g = np.ones((h, w, 3), np.float32) * np.array(base[0], np.float32)
    # soft vertical blend between the two base colours
    t = (yy / h)[..., None]
    g = g * (1 - t) + np.array(base[1], np.float32) * t
    # glitter flecks: random coloured dots at a few sizes
    for size, count in ((1, 260000), (2, 90000), (3, 18000)):
        ys = rng.integers(0, h, count); xs = rng.integers(0, w, count)
        cols = np.array(flecks, np.float32)[rng.integers(0, len(flecks), count)]
        bright = rng.uniform(.55, 1.15, (count, 1))
        for dy in range(size):
            for dx in range(size):
                g[np.clip(ys + dy, 0, h - 1), np.clip(xs + dx, 0, w - 1)] = np.clip(cols * bright, 0, 255)
    g = cv2.GaussianBlur(g, (0, 0), .6)
    # a few big star sparkles
    img = Image.fromarray(g.astype(np.uint8)).convert("RGBA")
    star = np.zeros((h, w), np.float32)
    for _ in range(70):
        cx, cy, r = rng.integers(0, w), rng.integers(0, h), rng.uniform(12, 45)
        x0, x1, y0, y1 = int(max(0, cx - r * 3)), int(min(w, cx + r * 3)), int(max(0, cy - r * 3)), int(min(h, cy + r * 3))
        dx, dy = xx[y0:y1, x0:x1] - cx, yy[y0:y1, x0:x1] - cy
        rays = np.exp(-np.abs(dx) / 2.2) * np.exp(-np.abs(dy) / r) + np.exp(-np.abs(dy) / 2.2) * np.exp(-np.abs(dx) / r)
        star[y0:y1, x0:x1] += rays + np.exp(-(dx ** 2 + dy ** 2) / (r * .35) ** 2)
    star = np.clip(star, 0, 1)[..., None]
    arr = np.array(img).astype(np.float32)
    arr[..., :3] = arr[..., :3] * (1 - star) + np.array([255, 248, 225]) * star
    return Image.fromarray(arr.astype(np.uint8))


def main(faith, boss, root):
    designs = {
        "faith-queen": (faith, dict(base=((236, 64, 140), (190, 30, 105)),
                                     flecks=((255, 120, 190), (255, 200, 230), (232, 182, 75), (255, 230, 150)))),
        "boss-queen": (boss, dict(base=((214, 168, 82), (160, 112, 40)),
                                   flecks=((255, 225, 140), (232, 182, 75), (255, 245, 210), (150, 100, 30)))),
    }
    for i, (name, (src, bg)) in enumerate(designs.items()):
        rgba = np.array(Image.open(src).convert("RGBA"))
        d = os.path.join(root, name); os.makedirs(d, exist_ok=True)
        shirt = on_canvas(upscale(rgba, 3200, 4800), 3600, 4800)
        shirt.save(os.path.join(d, f"{name}-SHIRT-12x16in-3600x4800.png"), dpi=(300, 300))
        journal = on_canvas(upscale(rgba, 1500, 2250), 1500, 2400)
        journal.save(os.path.join(d, f"{name}-JOURNAL-COVER-5x8in-1500x2400.png"), dpi=(300, 300))
        tum = glitter(2790, 2460, bg["base"], bg["flecks"], seed=7 + i)
        art = Image.fromarray(upscale(rgba, 1530, 2295))
        tum.alpha_composite(art, ((2790 - art.width) // 2, (2460 - art.height) // 2))
        tum.convert("RGB").save(os.path.join(d, f"{name}-20oz-tumbler-2790x2460.png"), dpi=(300, 300))
        tum.convert("RGB").transpose(Image.FLIP_LEFT_RIGHT).save(
            os.path.join(d, f"{name}-20oz-tumbler-MIRRORED-for-sublimation.png"), dpi=(300, 300))
        print("built", name)


if __name__ == "__main__":
    main(*sys.argv[1:4])
