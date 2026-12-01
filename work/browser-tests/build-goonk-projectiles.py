"""Draws the Goonk ranged projectiles (vomit, fart cloud, fireball, energy orb,
felt ball) as VCMI missile animations.

Each projectile is drawn pointing right, supersampled, then rotated to the
five missile frame angles used by the Goonk shooters (90, 45, 0, -45, -90;
positive angles shoot upwards). VCMI mirrors group 0 for shots to the left.

Usage: python3 work/browser-tests/build-goonk-projectiles.py
"""
import json
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'mod', 'goonk', 'Content', 'Sprites', 'goonk')
ANGLES = [90, 45, 0, -45, -90]
SS = 4  # supersampling factor


def canvas(w, h):
    return Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0))


def blob(draw, cx, cy, rx, ry, fill):
    draw.ellipse([(cx - rx) * SS, (cy - ry) * SS, (cx + rx) * SS, (cy + ry) * SS], fill=fill)


def felt(img, rng, strength=22, alpha_only_where=True):
    """Adds a fine fibrous noise so the effects match the felt creatures."""
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            n = rng.randint(-strength, strength)
            px[x, y] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)), a)
    return img


def finish(img, w, h, blur=0.0):
    if blur:
        img = img.filter(ImageFilter.GaussianBlur(blur * SS))
    return img.resize((w, h), Image.LANCZOS)


def vomit(rng):
    w, h = 60, 34
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    # trailing droplets (left), growing towards the head of the splash
    for i, (x, y, r) in enumerate([(5, 18, 1.6), (10, 14, 2.0), (12, 22, 1.8), (17, 17, 2.6), (20, 11, 1.7), (22, 24, 2.0)]):
        blob(d, x, y, r, r * 0.9, (126, 170, 34, 235))
    # main glob: overlapping lumps in sickly greens and yellows
    lumps = [(40, 17, 13, 9.5, (118, 168, 30, 255)), (33, 15, 9, 7, (140, 182, 40, 255)),
             (46, 13, 8, 6, (150, 190, 46, 255)), (44, 22, 9, 6, (104, 150, 26, 255)),
             (52, 17, 6, 5.5, (160, 196, 52, 255)), (28, 19, 6, 5, (128, 172, 34, 255))]
    for cx, cy, rx, ry, c in lumps:
        blob(d, cx, cy, rx, ry, c)
    # chunks
    for _ in range(14):
        cx = rng.uniform(30, 54); cy = rng.uniform(10, 24); r = rng.uniform(1.0, 2.2)
        c = rng.choice([(196, 160, 60, 255), (170, 120, 40, 255), (212, 196, 92, 255), (88, 120, 20, 255)])
        blob(d, cx, cy, r, r * rng.uniform(0.7, 1.0), c)
    # wet highlights
    for cx, cy, r in [(44, 12, 2.0), (36, 12, 1.4), (51, 14, 1.2)]:
        blob(d, cx, cy, r, r * 0.7, (232, 248, 170, 210))
    felt(img, rng, 14)
    return finish(img, w, h, blur=0.15)


def fart(rng):
    w, h = 58, 38
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    # small puffs trailing behind
    for x, y, r, a in [(6, 21, 3.0, 120), (11, 15, 3.6, 140), (14, 24, 3.2, 140), (19, 18, 4.4, 170)]:
        blob(d, x, y, r, r, (170, 186, 70, a))
    # main cloud made of puffs, darker underside, lighter top
    puffs = [(36, 21, 11, 160, 176, 58), (28, 18, 8, 172, 188, 70), (44, 15, 9, 184, 198, 84),
             (47, 24, 8, 150, 166, 50), (38, 12, 7, 196, 206, 98), (30, 26, 7, 146, 160, 48),
             (51, 18, 6, 190, 202, 90)]
    for cx, cy, r, R, G, B in puffs:
        blob(d, cx, cy, r, r * 0.92, (R, G, B, 225))
    # stink swirls
    for cx, cy, r in [(36, 19, 5), (45, 17, 3.5)]:
        d.arc([(cx - r) * SS, (cy - r) * SS, (cx + r) * SS, (cy + r) * SS], 200, 470, fill=(110, 126, 34, 200), width=int(1.1 * SS))
    img = felt(img, rng, 12)
    return finish(img, w, h, blur=0.55)


def fireball(rng):
    w, h = 64, 30
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    # flame tail: tapered tongues from left to the core
    for i in range(26):
        t = i / 25
        x = 6 + t * 36
        r = 1.5 + t * 8.5
        y = 15 + math.sin(t * 9 + rng.random()) * (1 - t) * 3
        col = (int(200 + 55 * t), int(40 + 120 * t), int(10 + 30 * t), int(90 + 150 * t))
        blob(d, x, y, r, r * 0.8, col)
    # core layers: red edge, orange, yellow, white-hot centre
    for r, col in [(11, (230, 70, 20, 255)), (9, (252, 130, 30, 255)), (6.5, (255, 196, 60, 255)), (3.8, (255, 246, 200, 255))]:
        blob(d, 47, 15, r, r * 0.92, col)
    # sparks
    for _ in range(10):
        x = rng.uniform(10, 40); y = rng.uniform(4, 26); r = rng.uniform(0.6, 1.2)
        blob(d, x, y, r, r, (255, 210, 90, 230))
    glow = img.filter(ImageFilter.GaussianBlur(3 * SS))
    out = Image.alpha_composite(glow, img)
    return finish(out, w, h, blur=0.2)


def energy_orb(rng):
    w, h = 56, 26
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    for i in range(20):
        t = i / 19
        x = 4 + t * 34; r = 1 + t * 5
        blob(d, x, 13, r, r * 0.7, (255, int(150 + 80 * t), int(40 + 60 * t), int(60 + 150 * t)))
    for r, col in [(9, (255, 150, 30, 255)), (7, (255, 200, 60, 255)), (4.5, (255, 240, 150, 255)), (2.4, (255, 255, 240, 255))]:
        blob(d, 43, 13, r, r, col)
    glow = img.filter(ImageFilter.GaussianBlur(3 * SS))
    return finish(Image.alpha_composite(glow, img), w, h, blur=0.15)


def felt_ball(rng):
    w, h = 34, 30
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    # motion streaks
    for y, length in [(11, 8), (15, 10), (19, 7)]:
        d.line([(2 * SS, y * SS), ((2 + length) * SS, y * SS)], fill=(120, 220, 210, 120), width=int(1.4 * SS))
    blob(d, 22, 15, 10, 10, (22, 140, 140, 255))
    blob(d, 21, 14, 8.5, 8.5, (34, 170, 165, 255))
    blob(d, 19, 11, 4, 3, (150, 236, 226, 200))
    # felt seam
    d.arc([14 * SS, 7 * SS, 32 * SS, 23 * SS], 110, 250, fill=(16, 110, 110, 255), width=int(1.2 * SS))
    img = felt(img, rng, 26)
    return finish(img, w, h, blur=0.2)


PROJECTILES = {
    'vomit-projectile': vomit,
    'fart-projectile': fart,
    'fire-projectile': fireball,
    'energy-projectile': energy_orb,
    'felt-ball-projectile': felt_ball,
}


def main():
    for name, draw in PROJECTILES.items():
        base = draw(random.Random(name))
        frames = []
        for angle in ANGLES:
            frame = base.rotate(angle, resample=Image.BICUBIC, expand=True)
            file = f'{name}-{angle}.png'.replace('--', '-m')
            frame.save(os.path.join(ROOT, file))
            frames.append('goonk/' + file)
        with open(os.path.join(ROOT, name + '.json'), 'w') as f:
            json.dump({'sequences': [{'group': 0, 'frames': frames}]}, f, indent=2)
            f.write('\n')
        print(name, base.size)


if __name__ == '__main__':
    main()
