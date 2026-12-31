"""Prepare the building sheets of the optional 3D towns from their versioned art.

Usage: python3 scripts/relief/prepare-sheets.py [town...]
Reads web/town/ and mod/goonk/ and writes, for each town, web/relief/<town>/ and
src/browser/relief/town/sheets/<town>-sheet.mts.
"""

import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
TOWNS = ROOT / "web/town"
OUTPUT = ROOT / "web/relief"
SHEETS = ROOT / "src/browser/relief/town/sheets"
EIGHTH_ART = ROOT / "src/browser/town/eighth/building-art.mts"
GOONK_ART = ROOT / "mod/goonk/Content/Sprites2x/goonk"
GOONK_PORTRAIT = TOWNS / "portrait-v2.webp"
TOWN_SIZE = (1024, 1536)
CLIFF_PLACE = (371, 77)
SHEET_WIDTH = 1024
SPACING = 4
ROUNDING = 64
MARGIN = 20
WINDOW_DETAIL = 2
WINDOW_LOOKS = {"glass": (1, 1), "opening": (0.85, 0), "gate": (0.8, 0.6), "lamp": (1, 0)}
NUMBER_STEP = 0.618
FAR_HEIGHT = 256
SKY_FADE = {
    "rampart": 60, "tower": 40, "inferno": 70, "necropolis": 50,
    "dungeon": 90, "stronghold": 50, "fortress": 110, "conflux": 50,
    "goonk": 40,
}
UNLIT = {"inferno": ("grail",), "goonk": ("dwellingLvl8", "dwellingUpLvl8")}
WATER = {"rampart", "tower", "dungeon", "conflux", "goonk"}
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


def portrait_of(town):
    if town == "goonk":
        portrait = Image.open(GOONK_PORTRAIT).convert("RGB")
        return portrait.resize(TOWN_SIZE, Image.LANCZOS)
    return Image.open(TOWNS / town / "portrait-v1.webp").convert("RGB")


def without_neighbour(name, picture):
    """Remove the piece of another drawing left above two Goonk buildings."""
    picture = picture.copy()
    if name.startswith("mageGuild"):
        picture[:10, :, 3] = 0
        picture[:14, :86, 3] = 0
        picture[:14, 93:, 3] = 0
    if name.endswith("Lvl7"):
        picture[:7, :81, 3] = 0
    return picture


def cropped(picture):
    rows, columns = np.nonzero(picture[..., 3])
    return picture[rows.min():rows.max() + 1, columns.min():columns.max() + 1]


def goonk_pictures():
    pictures = {}
    for path in sorted(GOONK_ART.glob("structure-*.png")):
        name = path.stem.removeprefix("structure-")
        if name.startswith("horde"):
            continue
        picture = cropped(np.array(Image.open(path).convert("RGBA")))
        pictures[name] = cropped(without_neighbour(name, picture))
    return pictures


def pictures_of(town):
    if town == "goonk":
        return goonk_pictures()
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
    areas, known, left, top, row = {}, {}, 0, 0, 0
    for name, picture in sorted(pictures.items(), key=lambda entry: -entry[1].shape[0]):
        height, width = picture.shape[:2]
        drawing = (width, height, picture.tobytes())
        if drawing in known:
            areas[name] = known[drawing]
            continue
        if left + width + 2 * SPACING > SHEET_WIDTH:
            left, top, row = 0, top + row, 0
        areas[name] = (left + SPACING, top + SPACING, width, height)
        known[drawing] = areas[name]
        left += width + 2 * SPACING
        row = max(row, height + 2 * SPACING)
    return areas, -(-(top + row) // ROUNDING) * ROUNDING


def traced_windows(areas, size):
    picture = Image.new("RGB", [side * WINDOW_DETAIL for side in size])
    brush = ImageDraw.Draw(picture)
    outlines = json.loads((ROOT / "scripts/relief/castle-windows.json").read_text())
    for name, kinds in outlines.items():
        if name not in areas:
            continue
        left, top = areas[name][:2]
        for kind, (force, bars) in WINDOW_LOOKS.items():
            shapes = [shape for shape in kinds.get(kind, "").split("Z") if shape]
            for index, shape in enumerate(shapes):
                corners = [part.split() for part in re.split("[ML]", shape) if part]
                points = [
                    ((left + float(x)) * WINDOW_DETAIL, (top + float(y)) * WINDOW_DETAIL)
                    for x, y in corners
                ]
                look = (force, index * NUMBER_STEP % 1, bars)
                brush.polygon(points, fill=tuple(int(share * 255) for share in look))
    return picture


def painted_lights(colours, shape, unlit):
    shape = shape.copy()
    for left, top, width, height in unlit:
        shape[top:top + height, left:left + width] = 0
    paint = colours.astype(float) / 255
    red, blue = paint[..., 0], paint[..., 2]
    force = np.clip((red - 0.62) / 0.25, 0, 1) * np.clip((red - blue - 0.42) / 0.25, 0, 1)
    force = np.round(force * (shape > 128) * 15) * 17
    numbers = np.where(force > 0, 96, 0)
    return Image.fromarray(np.dstack([force, numbers, force * 0]).astype(np.uint8))


def prepare_land(town, folder):
    portrait = portrait_of(town)
    red, green, blue = np.moveaxis(np.array(portrait).astype(float), 2, 0)
    water = np.zeros_like(red)
    if town in WATER:
        water = ((blue > red + 40) & (green > red + 18) & (blue < 215)).astype(float)
        water = np.clip((soften(water, 2.5) - 0.45) * 4, 0, 1)
        water[:FAR_HEIGHT] = 0
    land = Image.fromarray(((1 - water) * 255).astype(np.uint8))
    land.resize((land.width // 2, land.height // 2), Image.BOX).save(folder / "land.png", optimize=True)
    rows = np.clip(np.arange(FAR_HEIGHT) / SKY_FADE[town], 0, 1)
    fade = np.repeat((rows * rows * (3 - 2 * rows) * 255).astype(np.uint8)[:, None], portrait.width, 1)
    Image.fromarray(fade).save(folder / "far-shape.png", optimize=True)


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
    if town == "castle":
        windows = traced_windows(areas, (SHEET_WIDTH, height))
    else:
        unlit = [areas[name] for name in UNLIT.get(town, ())]
        windows = painted_lights(colours, shape, unlit)
        prepare_land(town, folder)
    windows.save(folder / "windows.png", optimize=True)
    colours = Image.fromarray(spread(colours, shape > 0))
    colours.save(folder / "buildings.webp", quality=92, method=6)
    Image.fromarray(relief).save(folder / "relief.webp", quality=82, method=6)
    Image.fromarray(shape).save(folder / "shape.png", optimize=True)
    write_areas(town, areas, height)
    sizes = [(folder / name).stat().st_size // 1024 for name in ("buildings.webp", "relief.webp", "shape.png", "windows.png", "land.png", "far-shape.png")]
    print(town, height, sizes)


every_town = [*json.loads((TOWNS / "building-art.json").read_text()), "goonk"]

for name in sys.argv[1:] or every_town:
    prepare(name)
