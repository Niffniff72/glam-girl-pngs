"""Studio t-shirt mockup for the Love & Touchdowns design.
Usage: python3 mockup.py  -> writes mockup-black.jpg and mockup-white.jpg next to this file."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 2400, 3000
SS = 2  # supersampling for smooth edges
rng = np.random.default_rng(7)


def bez(p0, p1, p2, n=40):
    t = np.linspace(0, 1, n)[:, None]
    return ((1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t ** 2 * p2).tolist()


def tee_outline():
    P = lambda x, y: np.array([x, y], float)
    pts = []
    # left half, from neck center down around to hem center, then mirror
    pts += bez(P(1200, 600), P(1075, 595), P(1040, 450))           # neckline
    pts += bez(P(1040, 450), P(840, 470), P(640, 540))             # shoulder
    pts += bez(P(640, 540), P(450, 620), P(330, 1000))             # sleeve top
    pts += bez(P(330, 1000), P(440, 1080), P(565, 1120))           # sleeve hem
    pts += bez(P(565, 1120), P(600, 1030), P(645, 960))            # under sleeve
    pts += bez(P(645, 960), P(612, 1700), P(625, 2470))            # side seam
    pts += bez(P(625, 2470), P(900, 2500), P(1200, 2495))          # hem
    left = pts
    right = [[2400 - x, y] for x, y in reversed(left)]
    return left + right


def mask_from(points, blur=0):
    m = Image.new("L", (W * SS, H * SS), 0)
    ImageDraw.Draw(m).polygon([(x * SS, y * SS) for x, y in points], fill=255)
    m = m.resize((W, H), Image.LANCZOS)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m


def smooth_noise(scale, amp):
    small = rng.standard_normal((H // scale + 2, W // scale + 2)).astype(np.float32)
    img = Image.fromarray(((small * 40) + 128).clip(0, 255).astype(np.uint8))
    img = img.resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(scale / 2))
    return (np.asarray(img, np.float32) / 255 - 0.5) * amp


def folds():
    """Soft vertical drape folds + a few diagonal wrinkles near the sleeves."""
    f = Image.new("L", (W, H), 128)
    d = ImageDraw.Draw(f)
    for x, w, v in [(760, 70, 90), (930, 45, 160), (1470, 55, 100), (1650, 75, 160), (1230, 30, 115)]:
        d.line([(x, 1000), (x + 25, 1800), (x - 15, 2480)], fill=v, width=w)
    for (a, b), v in [(((660, 1000), (900, 1250)), 95), (((1740, 1000), (1500, 1250)), 95),
                      (((450, 700), (560, 1050)), 165), (((1950, 700), (1840, 1050)), 90),
                      (((660, 2300), (920, 2460)), 160), (((1740, 2300), (1480, 2460)), 100)]:
        d.line([a, b], fill=v, width=45)
    f = f.filter(ImageFilter.GaussianBlur(55))
    return (np.asarray(f, np.float32) - 128) / 128


def backdrop(top, bottom):
    y = np.linspace(0, 1, H)[:, None, None]
    g = np.array(top, np.float32) * (1 - y) + np.array(bottom, np.float32) * y
    g = np.repeat(g, W, axis=1)
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H * 0.45) / (H * 0.75)) ** 2)
    g *= (1 - 0.22 * np.clip(r, 0, 1) ** 2)[..., None]
    g += rng.normal(0, 1.2, g.shape)  # anti-banding grain
    return g


def render(shirt_rgb, bg_top, bg_bottom, out, label_color):
    outline = tee_outline()
    m = np.asarray(mask_from(outline), np.float32) / 255
    bg = backdrop(bg_top, bg_bottom)

    # floor/contact shadow
    sh = np.asarray(mask_from([[x, y + 40] for x, y in outline], blur=45), np.float32) / 255
    bg *= (1 - 0.28 * sh)[..., None]

    # fabric shading
    base = np.array(shirt_rgb, np.float32)
    dark = sum(shirt_rgb) < 150
    light = 1 + (0.30 if dark else 0.10) * folds() + smooth_noise(24, 0.06)
    yy, xx = np.mgrid[0:H, 0:W]
    light *= 1.04 - 0.10 * (yy / H) - 0.06 * np.abs(xx - W / 2) / (W / 2)  # key light from top
    knit = rng.normal(0, 4.0, (H, W, 1)).astype(np.float32)
    lift = 22 if sum(shirt_rgb) < 150 else 0  # keep black tees from crushing to pure black
    shirt = (base + lift) * light[..., None] + knit
    if dark:  # multiplicative shading barely shows on black, so add soft sheen too
        fl = folds()
        shirt += (np.clip(fl, 0, None) * 30 - np.clip(-fl, 0, None) * 12)[..., None]
        shirt += (18 * np.clip(1 - yy / (H * 0.6), 0, 1))[..., None]

    # edge darkening for a rounded, 3D garment
    inner = np.asarray(mask_from(outline).filter(ImageFilter.GaussianBlur(40)), np.float32) / 255
    shirt *= (0.78 + 0.22 * inner)[..., None]

    # collar rib + inside of neck
    neck = bez(np.array([1040., 450]), np.array([1200., 425]), np.array([1360., 450]))
    neck += bez(np.array([1360., 450]), np.array([1325., 595]), np.array([1200., 600]))
    neck += bez(np.array([1200., 600]), np.array([1075., 595]), np.array([1040., 450]))
    nm = np.asarray(mask_from(neck), np.float32) / 255
    inside = (base + lift) * 0.55
    shirt = shirt * (1 - nm[..., None]) + inside * nm[..., None]
    rib = Image.new("L", (W, H), 0)
    rd = ImageDraw.Draw(rib)
    front = bez(np.array([1035., 445]), np.array([1072., 612]), np.array([1200., 618]))
    front += bez(np.array([1200., 618]), np.array([1328., 612]), np.array([1365., 445]))
    rd.line([tuple(p) for p in front], fill=255, width=34, joint="curve")
    rib = np.asarray(rib.filter(ImageFilter.GaussianBlur(2)), np.float32) / 255
    shirt = shirt * (1 - 0.18 * rib[..., None])
    seam = Image.new("L", (W, H), 0)
    ImageDraw.Draw(seam).line([tuple(p) for p in bez(np.array([1028., 462]), np.array([1068., 640]),
                                                       np.array([1200., 646]))] +
                              [tuple(p) for p in bez(np.array([1200., 646]), np.array([1332., 640]),
                                                       np.array([1372., 462]))], fill=255, width=4)
    seam = np.asarray(seam.filter(ImageFilter.GaussianBlur(1)), np.float32) / 255
    shirt *= (1 - 0.25 * seam)[..., None]

    # print the design: fabric light affects ink, plus slight softness
    art = Image.open(os.path.join(HERE, "design.png")).convert("RGBA")
    art = art.crop(art.getbbox())
    aw = 800
    art = art.resize((aw, int(art.height * aw / art.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    canvas.paste(art, ((W - aw) // 2, 760), art)
    a = np.asarray(canvas, np.float32)
    ink, alpha = a[..., :3], a[..., 3:] / 255 * 0.97
    ink = ink * (0.92 + 0.08 * np.clip(light, 0.7, 1.2))[..., None] + knit * 0.6
    shirt = shirt * (1 - alpha) + ink * alpha

    img = bg * (1 - m[..., None]) + shirt * m[..., None]
    img = Image.fromarray(img.clip(0, 255).astype(np.uint8))

    # small boutique caption
    d = ImageDraw.Draw(img)
    try:
        f1 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf", 54)
        f2 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 34)
    except OSError:
        f1 = f2 = ImageFont.load_default()
    for text, font, y in [("LOVE & TOUCHDOWNS TEE", f1, 2690), ("GAME DAY  \u2022  SUPER BOWL COLLECTION", f2, 2775)]:
        tw = d.textlength(text, font=font)
        d.text(((W - tw) / 2, y), text, font=font, fill=label_color)
    img.save(os.path.join(HERE, out), quality=93)
    print("wrote", out)


if __name__ == "__main__":
    render((14, 14, 16), (246, 226, 228), (232, 202, 206), "mockup-black.jpg", (120, 70, 78))
    render((244, 242, 238), (58, 42, 48), (32, 24, 28), "mockup-white.jpg", (236, 200, 170))
