"""Paper grain for the BukuCerita picture book: public/buku/kertas.png (1600 × 620).

Near-white, so it is laid over each page with mix-blend-mode: multiply and only adds
a soft print texture: fine grain, a few fibres and gentle blotches.

Usage: python3 scripts/make_buku_kertas.py   (needs numpy and Pillow)
"""
import os

import numpy as np
from PIL import Image, ImageFilter

W, H = 1600, 620
rng = np.random.default_rng(5)
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "buku", "kertas.png")


def smooth_noise(scale):
    small = rng.random((H // scale + 2, W // scale + 2))
    img = Image.fromarray((small * 255).astype(np.uint8)).resize((W + 2 * scale, H + 2 * scale), Image.BICUBIC)
    return np.asarray(img, dtype=np.float32)[scale:scale + H, scale:scale + W] / 255.0


grain = rng.normal(0, 1, (H, W)).astype(np.float32)
grain = np.asarray(Image.fromarray(((grain * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8))
                   .filter(ImageFilter.GaussianBlur(0.6)), dtype=np.float32) / 255.0 - 0.5
blotch = smooth_noise(120) * 0.6 + smooth_noise(40) * 0.4

v = 247 - 10 * blotch + 16 * grain
# a few short fibres
fib = Image.new("L", (W, H), 0)
px = fib.load()
for _ in range(900):
    x, y = rng.integers(0, W), rng.integers(0, H)
    ang = rng.uniform(0, np.pi)
    ln = rng.integers(6, 22)
    for k in range(ln):
        xx = int(x + k * np.cos(ang))
        yy = int(y + k * np.sin(ang))
        if 0 <= xx < W and 0 <= yy < H:
            px[xx, yy] = 255
fib = np.asarray(fib.filter(ImageFilter.GaussianBlur(0.5)), dtype=np.float32) / 255.0
v -= fib * 14

rgb = np.stack([v + 1, v, v - 6], axis=-1).clip(0, 255).astype(np.uint8)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
Image.fromarray(rgb, "RGB").save(OUT, optimize=True)
print(OUT, os.path.getsize(OUT) // 1024, "KB")
