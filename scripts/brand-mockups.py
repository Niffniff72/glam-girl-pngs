"""Add a small "Digital Dream Gal Haven" brand mark to mockup / listing photos.

Usage: python3 scripts/brand-mockups.py <script.ttf> <photo.jpg> [photo.jpg ...]
Writes <photo>-branded.jpg next to each photo. Originals are not changed.
The mark sits bottom-centre over the photo (not over the design), large enough to
stay readable on Etsy thumbnails, soft enough not to distract.
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BRAND = "Digital Dream Gal Haven"
font_p, photos = sys.argv[1], sys.argv[2:]
for p in photos:
    im = Image.open(p).convert("RGBA")
    w, h = im.size
    size = max(28, int(w * 0.052))
    font = ImageFont.truetype(font_p, size)
    layer = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x, y = w // 2, int(h * 0.955)
    # soft shadow for legibility on light and dark areas
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((x + 2, y + 3), BRAND, font=font, anchor="mm", fill=(0, 0, 0, 120))
    layer.alpha_composite(sh.filter(ImageFilter.GaussianBlur(size * 0.08)))
    d.text((x, y), BRAND, font=font, anchor="mm", fill=(255, 255, 255, 225),
           stroke_width=max(1, size // 22), stroke_fill=(120, 85, 30, 160))
    im.alpha_composite(layer)
    out = os.path.splitext(p)[0] + "-branded.jpg"
    im.convert("RGB").save(out, quality=92)
    print(out)
