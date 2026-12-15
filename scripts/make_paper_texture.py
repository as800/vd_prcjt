"""Paper grain for the DuaHakim video: public/dua-hakim/kertas.jpg.

A mid-grey sheet (blended with soft-light over the picture) with soft mottling,
fine fibres and grain, so the whole frame reads as cut and layered paper.
Usage: python3 scripts/make_paper_texture.py
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1920, 1080
rng = np.random.default_rng(5)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "dua-hakim", "kertas.jpg")


def blurred_noise(sigma, amp):
    img = Image.fromarray(((rng.standard_normal((H, W)) * 40) + 128).clip(0, 255).astype("uint8"))
    arr = np.asarray(img.filter(ImageFilter.GaussianBlur(sigma)), dtype=np.float64) - 128
    return arr / (arr.std() + 1e-9) * amp


base = 128 + blurred_noise(60, 7) + blurred_noise(14, 4) + blurred_noise(1.2, 4) + rng.standard_normal((H, W)) * 3

fib = Image.new("L", (W, H), 128)
d = ImageDraw.Draw(fib)
for _ in range(5200):
    x, y = rng.uniform(0, W), rng.uniform(0, H)
    ang = rng.uniform(0, np.pi)
    length = rng.uniform(8, 46)
    pts = []
    for k in range(6):
        ang += rng.normal(0, 0.25)
        x += np.cos(ang) * length / 6
        y += np.sin(ang) * length / 6
        pts.append((x, y))
    tone = int(128 + rng.choice([-1, 1]) * rng.uniform(10, 26))
    d.line(pts, fill=tone, width=1)
fib = np.asarray(fib.filter(ImageFilter.GaussianBlur(0.6)), dtype=np.float64) - 128

out = np.clip(base + fib, 0, 255).astype("uint8")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
Image.fromarray(out).save(OUT, quality=88)
print("wrote", OUT)
