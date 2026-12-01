"""Draws the Goonk ranged projectiles and their impact effects.

Projectiles (vomit, fart cloud, fireball, energy orb, felt ball) are animated:
each one has FRAMES images per shot angle. The animation file lists, for the
five missile angles (90, 45, 0, -45, -90; positive shoots upwards), FRAMES
consecutive images: angle 0 uses frames 0..FRAMES-1, angle 1 the next ones,
and so on. The engine loops the frames of the chosen angle during the flight
and mirrors group 0 for shots to the left.

Each projectile also has an "<name>-impact" effect animation played on the
target when the projectile lands.

Usage: python3 work/browser-tests/build-goonk-projectiles.py
"""
import json
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'mod', 'goonk', 'Content', 'Sprites', 'goonk')
ANGLES = [90, 45, 0, -45, -90]
FRAMES = 8
IMPACT_FRAMES = 10
SS = 4  # supersampling factor


def canvas(w, h):
    return Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0))


def blob(d, cx, cy, rx, ry, fill):
    d.ellipse([(cx - rx) * SS, (cy - ry) * SS, (cx + rx) * SS, (cy + ry) * SS], fill=fill)


def fibres(img, seed, strength):
    """Fine fibrous noise so the effects match the felt creatures."""
    rng = random.Random(seed)
    px = img.load()
    w, h = img.size
    for y in range(0, h):
        for x in range(0, w):
            r, g, b, a = px[x, y]
            if a:
                n = rng.randint(-strength, strength)
                px[x, y] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)), a)
    return img


def glow(img, radius, strength=1.0):
    g = img.filter(ImageFilter.GaussianBlur(radius * SS))
    if strength != 1.0:
        a = g.getchannel('A').point(lambda v: min(255, int(v * strength)))
        g.putalpha(a)
    return Image.alpha_composite(g, img)


def finish(img, w, h, blur=0.0):
    if blur:
        img = img.filter(ImageFilter.GaussianBlur(blur * SS))
    return img.resize((w, h), Image.LANCZOS)


def wave(t, k=1.0, phase=0.0):
    return math.sin(2 * math.pi * (t * k + phase))


# ---------------------------------------------------------------- projectiles

def vomit(t):
    w, h = 84, 46
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    rng = random.Random('vomit')
    # stream of droplets trailing behind, scrolling backwards over the cycle
    for i in range(18):
        u = (i / 18 + t) % 1.0
        x = 4 + u * 44
        y = 23 + math.sin(i * 2.3 + t * 6.28) * (1 - u) * 9 + rng.uniform(-2, 2)
        r = 0.8 + u * 2.8
        blob(d, x, y, r, r * 0.85, (128, 176, 36, int(120 + 120 * u)))
    # main glob, squashing and stretching
    sx = 1 + 0.10 * wave(t)
    sy = 1 - 0.10 * wave(t)
    lumps = [(55, 23, 15, 11, (110, 160, 28)), (46, 21, 11, 8.5, (136, 182, 40)),
             (62, 17, 9, 7, (152, 194, 48)), (60, 29, 10, 7, (98, 146, 24)),
             (70, 23, 7, 6.5, (166, 202, 56)), (40, 25, 7, 6, (124, 170, 34))]
    for j, (cx, cy, rx, ry, c) in enumerate(lumps):
        off = 1.4 * wave(t, 1, j / 6)
        blob(d, 55 + (cx - 55) * sx, cy + off * 0.6, rx * sx, ry * sy, c + (255,))
    # chunks rolling inside the glob
    for i in range(18):
        a = rng.uniform(0, 6.28) + t * 6.28 * (1 if i % 2 else -1)
        rr = rng.uniform(2, 11)
        cx = 55 + math.cos(a) * rr * sx
        cy = 23 + math.sin(a) * rr * 0.65 * sy
        r = rng.uniform(1.1, 2.4)
        c = rng.choice([(200, 160, 58), (172, 118, 38), (220, 204, 98), (84, 116, 18), (230, 120, 60)])
        blob(d, cx, cy, r, r * 0.8, c + (255,))
    # bubbles and wet highlights
    for cx, cy, r in [(60, 15, 2.6), (49, 15, 1.8), (68, 18, 1.5)]:
        blob(d, cx, cy + 0.6 * wave(t, 2), r, r * 0.7, (236, 250, 176, 220))
    fibres(img, 'vomit', 12)
    img = glow(img, 2.0, 0.55)
    return finish(img, w, h, 0.1)


def fart(t):
    w, h = 84, 54
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    rng = random.Random('fart')
    # puffs drifting backwards and fading
    for i in range(9):
        u = (i / 9 + t) % 1.0
        x = 30 - u * 26
        y = 27 + math.sin(i * 1.7) * (4 + u * 8)
        r = 3 + u * 5
        blob(d, x, y, r, r, (178, 190, 78, int(170 * (1 - u))))
    # billowing cloud: puffs orbit and breathe
    breathe = 1 + 0.08 * wave(t)
    puffs = [(0, 0, 14), (-10, -3, 10), (9, -8, 11), (10, 7, 10), (0, -12, 9), (-8, 9, 9), (17, 0, 8), (-2, 10, 8)]
    for j, (dx, dy, r) in enumerate(puffs):
        a = t * 6.28 * 0.5
        rx = dx * math.cos(a) - dy * math.sin(a) * 0.3
        ry = dy + dx * math.sin(a) * 0.15
        shade = 150 + int(46 * (1 - (dy + 12) / 24))
        blob(d, 50 + rx * breathe, 27 + ry * breathe, r * breathe, r * 0.92 * breathe,
             (shade, shade + 14, max(40, shade - 104), 232))
    # stink swirls rotating
    for k, (cx, cy, r) in enumerate([(50, 26, 7), (60, 22, 4.5), (42, 30, 4)]):
        start = (t * 360 * (1 if k % 2 == 0 else -1) + k * 90) % 360
        d.arc([(cx - r) * SS, (cy - r) * SS, (cx + r) * SS, (cy + r) * SS], start, start + 250,
              fill=(102, 118, 30, 210), width=int(1.4 * SS))
    # little stink flies
    for k in range(3):
        a = t * 6.28 + k * 2.1
        blob(d, 50 + math.cos(a) * 24, 27 + math.sin(a * 2) * 18, 1.1, 1.1, (40, 40, 30, 255))
    fibres(img, 'fart', 10)
    return finish(img, w, h, 0.6)


def fireball(t):
    w, h = 92, 46
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    rng = random.Random('fire')
    # flickering flame tongues
    for i in range(34):
        u = i / 33
        x = 6 + u * 54
        jitter = wave(t, 2, i * 0.13) * (1 - u) * 5
        y = 23 + jitter
        r = 2 + u * 12 * (1 + 0.15 * wave(t, 3, i * 0.07))
        col = (int(190 + 65 * u), int(30 + 140 * u), int(8 + 40 * u), int(70 + 170 * u))
        blob(d, x, y, r, r * 0.78, col)
    cx = 68
    pulse = 1 + 0.08 * wave(t, 2)
    for r, col in [(15, (226, 60, 18)), (12.5, (250, 118, 26)), (9.5, (255, 180, 50)), (6.5, (255, 232, 140)), (3.6, (255, 255, 236))]:
        blob(d, cx, 23, r * pulse, r * 0.92 * pulse, col + (255,))
    # embers flying off
    for i in range(16):
        u = (rng.random() + t) % 1.0
        x = cx - 10 - u * 50
        y = 23 + rng.uniform(-14, 14) * u
        r = 0.7 + rng.random() * 1.1
        blob(d, x, y, r, r, (255, int(170 + 70 * rng.random()), 70, int(255 * (1 - u))))
    return finish(glow(img, 4, 1.1), w, h, 0.15)


def energy_orb(t):
    w, h = 80, 44
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    rng = random.Random('energy')
    cx, cy = 56, 22
    # comet tail
    for i in range(26):
        u = i / 25
        r = 1 + u * 7
        blob(d, 6 + u * 46, cy + wave(t, 1, i * 0.05) * (1 - u) * 3, r, r * 0.7,
             (255, int(140 + 90 * u), int(30 + 70 * u), int(40 + 170 * u)))
    # rotating rays
    for k in range(6):
        a = math.radians(k * 60 + t * 120)
        L = 13 + 3 * wave(t, 2, k / 6)
        d.line([(cx * SS, cy * SS), ((cx + math.cos(a) * L) * SS, (cy + math.sin(a) * L) * SS)],
               fill=(255, 236, 150, 180), width=int(1.5 * SS))
    pulse = 1 + 0.12 * wave(t, 2)
    for r, col in [(10, (255, 140, 24)), (8, (255, 196, 58)), (5.5, (255, 238, 150)), (3, (255, 255, 245))]:
        blob(d, cx, cy, r * pulse, r * pulse, col + (255,))
    # orbiting sparkles
    for k in range(4):
        a = t * 6.28 * 2 + k * 1.57
        sx, sy = cx + math.cos(a) * 14, cy + math.sin(a) * 9
        d.line([((sx - 2.5) * SS, sy * SS), ((sx + 2.5) * SS, sy * SS)], fill=(255, 255, 220, 255), width=int(1 * SS))
        d.line([(sx * SS, (sy - 2.5) * SS), (sx * SS, (sy + 2.5) * SS)], fill=(255, 255, 220, 255), width=int(1 * SS))
    return finish(glow(img, 4, 1.2), w, h, 0.1)


def felt_ball(t):
    w, h = 54, 44
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    cx, cy, R = 34, 22, 13
    # speed lines and loose fluff
    for k, (y, L) in enumerate([(14, 12), (19, 16), (24, 15), (29, 11)]):
        x0 = 2 + 3 * ((t + k * 0.25) % 1)
        d.line([(x0 * SS, y * SS), ((x0 + L) * SS, y * SS)], fill=(140, 232, 222, 150), width=int(1.4 * SS))
    blob(d, cx, cy, R + 1.5, R + 1.5, (10, 96, 98, 255))
    blob(d, cx, cy, R, R, (28, 158, 154, 255))
    blob(d, cx - 1, cy - 1, R - 2.5, R - 2.5, (40, 182, 176, 255))
    # spinning seam (two arcs rotate with the ball)
    rot = -t * 360
    for off in (0, 180):
        d.arc([(cx - R + 3) * SS, (cy - R + 1) * SS, (cx + R - 3) * SS, (cy + R - 1) * SS],
              rot + off + 20, rot + off + 140, fill=(12, 104, 104, 255), width=int(1.6 * SS))
    blob(d, cx - 4, cy - 5, 5, 3.5, (170, 244, 236, 190))
    img = fibres(img, 'ball', 28)
    return finish(glow(img, 1.5, 0.4), w, h, 0.15)


# ---------------------------------------------------------------- impacts

def burst(p, size, draw_fn):
    img = canvas(size, size)
    d = ImageDraw.Draw(img)
    draw_fn(d, p, size / 2, random.Random(draw_fn.__name__))
    return img


def splash_vomit(d, p, c, rng):
    for i in range(36):
        a = rng.uniform(0, 6.28)
        dist = (6 + rng.uniform(14, 50) * p) * (1.0 if i % 3 else 0.7)
        r = (4.2 - 2.8 * p) * rng.uniform(0.7, 1.5)
        y = c + math.sin(a) * dist * 0.6 + 20 * p * p
        blob(d, c + math.cos(a) * dist, y, r, r * 0.85, (130, 180, 40, int(255 * (1 - p ** 3))))
    r = 16 * (1 - p) + 5
    for k in range(6):  # irregular splat that spreads and drips
        a = k * 1.05 + 0.4
        dist = 4 + 10 * p
        blob(d, c + math.cos(a) * dist * 1.3, c + math.sin(a) * dist * 0.7 + 8 * p * p, r * 0.75, r * 0.55,
             (104 + 8 * k, 156 + 4 * k, 26, int(255 * (1 - p))))
    for i in range(8):
        a = rng.uniform(0, 6.28)
        blob(d, c + math.cos(a) * r, c + math.sin(a) * r * 0.5, 2.2, 1.8, (200, 160, 60, int(255 * (1 - p))))


def splash_fart(d, p, c, rng):
    for i in range(12):
        a = i / 12 * 6.28 + rng.uniform(-0.2, 0.2)
        dist = 6 + 30 * p
        r = 8 + 10 * p
        shade = 160 + rng.randint(-12, 24)
        blob(d, c + math.cos(a) * dist, c + math.sin(a) * dist * 0.75 - 6 * p, r, r * 0.9,
             (shade, shade + 14, 70, int(220 * (1 - p) ** 1.3)))
    blob(d, c, c, 16 * (1 - p) + 6, 14 * (1 - p) + 5, (150, 166, 52, int(230 * (1 - p))))
    for k in range(3):
        r = 6 + 26 * p + k * 6
        d.arc([(c - r) * SS, (c - r * 0.8) * SS, (c + r) * SS, (c + r * 0.8) * SS], k * 40, k * 40 + 220,
              fill=(110, 126, 34, int(200 * (1 - p))), width=int(1.4 * SS))


def splash_fire(d, p, c, rng):
    r = 6 + 34 * p ** 0.7
    alpha = int(255 * (1 - p) ** 1.2)
    if p > 0.35:  # rising soft smoke, behind the blast
        for i in range(7):
            a = -math.pi / 2 + (i - 3) * 0.45
            sr = 9 + 10 * p
            blob(d, c + math.cos(a) * r * 0.8, c + math.sin(a) * r * 0.6 - 14 * p, sr, sr * 0.85,
                 (84, 72, 66, int(110 * (1 - p))))
    for rr, col in [(1.0, (210, 50, 16)), (0.82, (250, 120, 28)), (0.6, (255, 190, 60)), (0.35, (255, 246, 190))]:
        blob(d, c, c, r * rr, r * rr * 0.85, col + (alpha,))
    for i in range(22):
        a = rng.uniform(0, 6.28)
        dist = 8 + 46 * p * rng.uniform(0.6, 1.0)
        blob(d, c + math.cos(a) * dist, c + math.sin(a) * dist * 0.8, 1.7, 1.7, (255, 210, 90, alpha))


def splash_energy(d, p, c, rng):
    alpha = int(255 * (1 - p) ** 1.1)
    for k in range(12):
        a = math.radians(k * 30 + 10 * p)
        L = 10 + 40 * p ** 0.6 * (1 if k % 2 else 0.7)
        d.line([(c * SS, c * SS), ((c + math.cos(a) * L) * SS, (c + math.sin(a) * L) * SS)],
               fill=(255, 230, 140, alpha), width=int(2 * SS))
    r = 4 + 18 * (1 - abs(1 - 2 * p))
    blob(d, c, c, r, r, (255, 220, 110, alpha))
    blob(d, c, c, r * 0.5, r * 0.5, (255, 255, 240, alpha))
    rr = 8 + 40 * p
    d.ellipse([(c - rr) * SS, (c - rr) * SS, (c + rr) * SS, (c + rr) * SS], outline=(255, 200, 80, alpha), width=int(1.6 * SS))


def splash_felt(d, p, c, rng):
    alpha = int(255 * (1 - p ** 2))
    for i in range(18):
        a = rng.uniform(0, 6.28)
        dist = 4 + 34 * p * rng.uniform(0.5, 1.0)
        x = c + math.cos(a) * dist
        y = c + math.sin(a) * dist * 0.8 + 16 * p * p
        r = rng.uniform(1.6, 3.2)
        col = rng.choice([(28, 158, 154), (60, 200, 190), (150, 236, 226)])
        blob(d, x, y, r, r * 0.8, col + (alpha,))
    for k in range(5):  # little stars
        a = k * 1.256 + p
        sx, sy = c + math.cos(a) * (10 + 18 * p), c + math.sin(a) * (8 + 12 * p) - 8
        L = 3 * (1 - p) + 1
        d.line([((sx - L) * SS, sy * SS), ((sx + L) * SS, sy * SS)], fill=(255, 250, 200, alpha), width=int(1.2 * SS))
        d.line([(sx * SS, (sy - L) * SS), (sx * SS, (sy + L) * SS)], fill=(255, 250, 200, alpha), width=int(1.2 * SS))


PROJECTILES = {
    'vomit-projectile': (vomit, splash_vomit, 'vomit'),
    'fart-projectile': (fart, splash_fart, 'fart'),
    'fire-projectile': (fireball, splash_fire, 'fire'),
    'energy-projectile': (energy_orb, splash_energy, 'energy'),
    'felt-ball-projectile': (felt_ball, splash_felt, 'felt'),
}


def clean(prefix):
    for name in os.listdir(ROOT):
        if name.startswith(prefix + '-') and name.endswith('.png'):
            os.remove(os.path.join(ROOT, name))


def main():
    for name, (draw, splash, seed) in PROJECTILES.items():
        clean(name)
        bases = [draw(i / FRAMES) for i in range(FRAMES)]
        frames = []
        for angle in ANGLES:
            tag = str(angle).replace('-', 'm')
            for i, base in enumerate(bases):
                file = f'{name}-{tag}-{i}.png'
                base.rotate(angle, resample=Image.BICUBIC, expand=True).save(os.path.join(ROOT, file))
                frames.append('goonk/' + file)
        with open(os.path.join(ROOT, name + '.json'), 'w') as f:
            json.dump({'sequences': [{'group': 0, 'frames': frames}]}, f, indent=2)
            f.write('\n')
        impact = []
        size = 112
        for i in range(IMPACT_FRAMES):
            p = (i + 1) / IMPACT_FRAMES
            drawn = burst(p, size, splash)
            # Effects are anchored on the target's hex: lift them onto the body.
            img = canvas(size, size)
            img.paste(drawn, (0, -18 * SS), drawn)
            img = glow(img, 2.5, 0.6) if seed in ('fire', 'energy') else img
            file = f'{name}-impact-{i}.png'
            finish(img, size, size, 0.3 if seed == 'fart' else 0.1).save(os.path.join(ROOT, file))
            impact.append('goonk/' + file)
        with open(os.path.join(ROOT, name + '-impact.json'), 'w') as f:
            json.dump({'sequences': [{'group': 0, 'frames': impact}]}, f, indent=2)
            f.write('\n')
        print(name, bases[0].size)


if __name__ == '__main__':
    main()
