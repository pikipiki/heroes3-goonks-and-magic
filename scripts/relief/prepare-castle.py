"""Prepare the Castle scenery of the optional 3D town from its versioned portrait.

Usage: python3 scripts/relief/prepare-castle.py
Reads web/town/castle/portrait-v1.webp and writes web/relief/castle/.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
PORTRAIT = ROOT / "web/town/castle/portrait-v1.webp"
OUTPUT = ROOT / "web/relief/castle"
UNIT = 1024 / 900
BACKDROP_HEIGHT = 448
FAR_HEIGHT = 256
CLIFF_BOX = (371, 77, 516, 312)
SKYLINE = [
    (0, 64), (50, 62), (110, 53), (150, 66), (185, 56), (235, 52), (290, 67),
    (330, 66), (380, 55), (430, 68), (520, 70), (560, 58), (610, 43), (640, 50),
    (690, 36), (720, 40), (765, 25), (800, 42), (850, 50), (900, 52),
]
CLIFF = [
    (332, 218), (328, 196), (346, 186), (362, 165), (367, 112), (384, 98),
    (430, 93), (438, 66), (456, 66), (472, 90), (566, 90), (588, 80), (618, 92),
    (630, 62), (652, 70), (656, 88), (674, 73), (700, 76), (714, 98), (750, 100),
    (753, 135), (772, 180), (778, 215), (752, 252), (752, 276), (706, 284),
    (692, 318), (655, 342), (600, 334), (545, 322), (520, 292), (440, 296),
    (414, 282), (410, 256), (370, 252),
]
RIVER = [
    (760, 760), (900, 740), (900, 1130), (820, 1220), (700, 1350), (470, 1350),
    (480, 1300), (620, 1240), (700, 1170), (780, 1120), (860, 1040), (860, 870),
    (790, 800),
]
LAKE = [(165, 118), (320, 112), (320, 142), (165, 140)]


def soften(values, radius):
    reach = int(radius * 3) + 1
    kernel = np.exp(-0.5 * (np.arange(-reach, reach + 1) / radius) ** 2)
    kernel /= kernel.sum()
    padded = np.pad(values.astype(np.float32), ((reach, reach), (0, 0)))
    rows = sum(kernel[i] * padded[i:i + values.shape[0]] for i in range(2 * reach + 1))
    padded = np.pad(rows, ((0, 0), (reach, reach)))
    return sum(kernel[i] * padded[:, i:i + values.shape[1]] for i in range(2 * reach + 1))


def polygon(points, width, height):
    mask = Image.new("L", (width * 2, height * 2))
    corners = [(x * UNIT * 2, y * UNIT * 2) for x, y in points]
    ImageDraw.Draw(mask).polygon(corners, fill=255)
    return np.array(mask.resize((width, height), Image.BOX)).astype(np.float32) / 255


def find_skyline(picture):
    height, width = picture.shape[:2]
    points = np.array(SKYLINE, float) * UNIT
    guess = np.interp(np.arange(width), points[:, 0], points[:, 1])
    padded = np.pad(picture, ((8, 8), (0, 0), (0, 0)), "edge")
    line = np.zeros(width)
    for column in range(width):
        best = -1
        for row in range(max(1, int(guess[column]) - 5), int(guess[column]) + 6):
            below = padded[row + 8:row + 12, column].mean(0)
            above = padded[row + 4:row + 8, column].mean(0)
            contrast = np.abs(below - above).sum() * (1 - 0.1 * abs(row - guess[column]))
            if contrast > best:
                best, line[column] = contrast, row
    for reach in (2, 6):
        wide = np.pad(line, reach, "edge")
        line = np.array([np.median(wide[i:i + 2 * reach + 1]) for i in range(width)])
    return line


def fill_from_around(picture, hole):
    known = 1 - hole.astype(np.float32)
    filled, missing = picture.copy(), hole.copy()
    for radius in (2, 5, 12, 30, 70):
        weight = soften(known, radius)
        colours = [soften(picture[..., i] * known, radius) for i in range(3)]
        around = np.dstack([colour / np.maximum(weight, 1e-4) for colour in colours])
        found = missing & (weight > 0.06)
        filled[found] = around[found]
        missing &= ~found
    return filled


def save_colours(name, picture):
    pixels = Image.fromarray(picture.clip(0, 255).astype(np.uint8))
    pixels.save(OUTPUT / f"{name}.webp", quality=88, method=6)


def save_mask(name, mask, reduction=1):
    pixels = Image.fromarray((mask * 255).clip(0, 255).astype(np.uint8))
    size = (pixels.width // reduction, pixels.height // reduction)
    pixels.resize(size, Image.BOX).save(OUTPUT / f"{name}.png", optimize=True)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    picture = np.array(Image.open(PORTRAIT).convert("RGB")).astype(np.float32)
    height, width = picture.shape[:2]
    rows = np.arange(height, dtype=np.float32)[:, None]
    red, green, blue = (picture[..., i] for i in range(3))

    cliff = polygon(CLIFF, width, height)
    cliff *= 1 - ((blue > red + 6) & (rows < 150 * UNIT)).astype(np.float32)
    cliff = np.where(soften((cliff > 0.5).astype(np.float32), 1.5) > 0.5, cliff, 0)

    mirrored = picture.copy()
    source = np.concatenate([np.arange(150, 350), np.arange(349, 149, -1)])
    for column in range(340, width):
        mirrored[:, column] = picture[:, source[(column - 350) % 400]]
    hidden = soften((cliff > 0).astype(np.float32), 4) > 0.02
    share = np.clip(soften(hidden.astype(np.float32), 5) * 1.6, 0, 1)
    share = (share * np.clip((200 * UNIT - rows) / (40 * UNIT), 0, 1))[..., None]
    backdrop = picture * (1 - share) + mirrored * share

    skyline = find_skyline(picture)
    far = fill_from_around(backdrop, rows < skyline[None] + 1)[:FAR_HEIGHT]
    water = ((blue > red + 22) & (blue > green - 14)).astype(np.float32)
    water = np.clip((soften(water, 1.6) - 0.4) * 4, 0, 1)
    water *= np.maximum(polygon(RIVER, width, height), polygon(LAKE, width, height))

    top = 205 * UNIT
    base = np.clip((soften(cliff, 7) - 0.45) * 2.2, 0, 1) * np.clip((rows - top) / 20, 0, 1)
    base += soften(cliff, 0.8) * np.clip(1 - (rows - top) / 20, 0, 1)
    edge = np.where(rows > top, base, soften(cliff, 0.8))
    left, upper, across, down = CLIFF_BOX

    save_colours("backdrop", backdrop[:BACKDROP_HEIGHT])
    save_colours("far", far)
    save_mask("far-shape", np.clip(rows - skyline[None], 0, 1)[:FAR_HEIGHT])
    save_mask("land", 1 - water, 2)
    save_mask("cliff", edge[upper:upper + down, left:left + across])


main()
