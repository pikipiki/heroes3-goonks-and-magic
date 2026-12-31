"""Prepare the building sheets of the optional 3D towns from their versioned art.

Usage: python3 scripts/relief/prepare-sheets.py
Reads web/town/ and writes, for each town, web/relief/<town>/ and
src/browser/relief/town/sheets/<town>-sheet.mts.
"""

import json
import re
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
TOWNS = ROOT / "web/town"
OUTPUT = ROOT / "web/relief"
SHEETS = ROOT / "src/browser/relief/town/sheets"
EIGHTH_ART = ROOT / "src/browser/town/eighth/building-art.mts"
CLIFF_PLACE = (371, 77)
SHEET_WIDTH = 1024
SPACING = 4
ROUNDING = 64
MARGIN = 20
GATE = re.compile(r"^dwelling(?:Up2?)?Lvl7$")
GATE_FORCE = 0.2
FACING = 1.15


def soften(values, radius):
    reach = int(radius * 3) + 1
    kernel = np.exp(-0.5 * (np.arange(-reach, reach + 1) / radius) ** 2)
    kernel /= kernel.sum()

    def along(row):
        return np.convolve(row, kernel)[reach:reach + row.size]

    return np.apply_along_axis(along, 1, np.apply_along_axis(along, 0, values))


def soften_inside(values, shape, radius):
    return soften(values * shape, radius) / np.maximum(soften(shape, radius), 1e-3)


def relief_of(picture, force):
    pixels = np.pad(picture, ((MARGIN, MARGIN), (MARGIN, MARGIN), (0, 0))).astype(float)
    shape = (pixels[..., 3] > 0).astype(float)
    light = pixels[..., :3] @ [0.3, 0.59, 0.11] / 255 * shape
    heights = np.zeros_like(light)
    for radius, height in ((2, 3), (5, 7), (11, 13)):
        heights += height * np.clip((soften(shape, radius) - 0.5) * 2, 0, 1)
    detail = (light - soften_inside(light, shape, 3)) * shape
    heights = soften_inside(heights + soften(detail, 0.7) * 9, shape, 0.6)
    across = (np.roll(heights, 1, 1) - np.roll(heights, -1, 1)) * force / 2
    upward = (np.roll(heights, -1, 0) - np.roll(heights, 1, 0)) * force / 2
    length = np.sqrt(across**2 + upward**2 + FACING**2)
    depth = np.maximum(0, soften_inside(heights, shape, 5) - heights)
    hollow = np.maximum(0.25, 1 - depth * 0.13)
    relief = np.dstack([across / length / 2 + 0.5, upward / length / 2 + 0.5, hollow])
    return (relief[MARGIN:-MARGIN, MARGIN:-MARGIN] * 255).astype(np.uint8)


def spread(colours, known):
    colours, known = colours.astype(float), known.astype(float)
    for _ in range(SPACING):
        total = np.zeros_like(colours)
        count = np.zeros_like(known)
        for axis, step in ((0, 1), (0, -1), (1, 1), (1, -1)):
            near = np.roll(known, step, axis)
            total += np.roll(colours, step, axis) * near[..., None]
            count += near
        found = (known == 0) & (count > 0)
        colours[found] = total[found] / count[found][:, None]
        known[found] = 1
    return colours.clip(0, 255).astype(np.uint8)


def pictures_of(town):
    folder = TOWNS / town
    pictures = {
        path.stem: np.array(Image.open(path).convert("RGBA"))
        for path in sorted((folder / "structures").glob("*.webp"))
    }
    eighth = re.search(rf"\n  {town}: \{{\n    file: '([^']+)'", EIGHTH_ART.read_text())
    if eighth:
        picture = Image.open(TOWNS / "eighth" / eighth[1]).convert("RGBA")
        pictures["dwellingLvl8"] = np.array(picture)
    cliff = OUTPUT / town / "cliff.png"
    if cliff.exists():
        shape = np.array(Image.open(cliff).convert("L"))
        left, top = CLIFF_PLACE
        portrait = np.array(Image.open(folder / "portrait-v1.webp").convert("RGB"))
        part = portrait[top:top + shape.shape[0], left:left + shape.shape[1]]
        pictures["cliff"] = np.dstack([part, shape])
    return pictures


def plan(pictures):
    areas, left, top, row = {}, 0, 0, 0
    for name, picture in sorted(pictures.items(), key=lambda entry: -entry[1].shape[0]):
        height, width = picture.shape[:2]
        if left + width + 2 * SPACING > SHEET_WIDTH:
            left, top, row = 0, top + row, 0
        areas[name] = (left + SPACING, top + SPACING, width, height)
        left += width + 2 * SPACING
        row = max(row, height + 2 * SPACING)
    return areas, -(-(top + row) // ROUNDING) * ROUNDING


def write_areas(town, areas, height):
    lines = [
        f"  {name}: {{ x: {x}, y: {y}, w: {w}, h: {h} }},"
        for name, (x, y, w, h) in sorted(areas.items())
    ]
    SHEETS.mkdir(parents=True, exist_ok=True)
    (SHEETS / f"{town}-sheet.mts").write_text(
        "import type { TownSheet } from '../../contracts/town.types.mjs'\n\n"
        f"const HEIGHT = {height}\n\n"
        f"const AREAS: TownSheet['areas'] = {{\n" + "\n".join(lines) + "\n}\n\n"
        f"export const {town.upper()}_SHEET: TownSheet = {{\n"
        f"  width: {SHEET_WIDTH},\n  height: HEIGHT,\n  areas: AREAS,\n}}\n"
    )


def prepare(town):
    pictures = pictures_of(town)
    areas, height = plan(pictures)
    colours = np.zeros((height, SHEET_WIDTH, 3), np.uint8)
    relief = np.full((height, SHEET_WIDTH, 3), (127, 127, 255), np.uint8)
    shape = np.zeros((height, SHEET_WIDTH), np.uint8)
    for name, (x, y, w, h) in areas.items():
        place = (slice(y, y + h), slice(x, x + w))
        colours[place] = pictures[name][..., :3]
        shape[place] = pictures[name][..., 3]
        relief[place] = relief_of(pictures[name], GATE_FORCE if GATE.match(name) else 1)
    folder = OUTPUT / town
    folder.mkdir(parents=True, exist_ok=True)
    colours = Image.fromarray(spread(colours, shape > 0))
    colours.save(folder / "buildings.webp", quality=92, method=6)
    Image.fromarray(relief).save(folder / "relief.webp", quality=82, method=6)
    Image.fromarray(shape).save(folder / "shape.png", optimize=True)
    write_areas(town, areas, height)
    sizes = [(folder / name).stat().st_size // 1024 for name in ("buildings.webp", "relief.webp", "shape.png")]
    print(town, height, sizes)


for name in json.loads((TOWNS / "building-art.json").read_text()):
    prepare(name)
