import { townBuildingCrops } from './town-building-crops.mjs'
import type { SpriteCrop } from './town-building-crops.mjs'
import { localizedTownBuildingName } from './town-building-names.mjs'

export interface TownBuildingCaption {
  readonly key?: unknown
  readonly name?: string
  readonly label?: string
}

export interface TownBuildingSprite extends TownBuildingCaption {
  readonly artKey: string
  readonly w: number
  readonly h: number
  readonly layoutLabels?: readonly string[]
}

export type MeasureText = (text: string) => number

export interface Rect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

interface PreparedSprite {
  readonly crop: SpriteCrop | undefined
  readonly w: number
  readonly h: number
  readonly label: string
  readonly layoutLabels: string[]
}

interface Placement extends Rect {
  readonly hit: Rect
  readonly labelHeight: number
  readonly labelLines: string[]
  readonly _order: number
}

export type PackedTownBuilding<Building> = Building &
  PreparedSprite &
  Partial<Placement>

interface Cell<Building> {
  readonly building: Building
  readonly index: number
  readonly spriteWidth: number
  readonly spriteHeight: number
  readonly labelLines: string[]
  readonly labelHeight: number
  readonly w: number
  readonly h: number
}

const gap = 3
const scaleFactors = [
  1.65, 1.6, 1.55, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.05, 1,
  0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5,
]
const genericNames: Readonly<
  Record<string, readonly [english: string, french: string]>
> = {
  fort: ['Fort', 'Fort'],
  citadel: ['Citadel', 'Citadelle'],
  castle: ['Castle', 'Château'],
  villageHall: ['Hall', 'Mairie'],
  townHall: ['Hall', 'Mairie'],
  cityHall: ['Hall', 'Mairie'],
  capitol: ['Capitol', 'Capitole'],
  marketplace: ['Market', 'Marché'],
  blacksmith: ['Forge', 'Forge'],
  tavern: ['Tavern', 'Taverne'],
  resourceSilo: ['Silo', 'Silo'],
  shipyard: ['Shipyard', 'Chantier'],
  ship: ['Shipyard', 'Chantier'],
  grail: ['Grail', 'Graal'],
}

export function townBuildingLabel(
  building: TownBuildingCaption,
  faction: string,
  language = 'en',
): string {
  const given = building.label || building.name
  if (given) return given

  const key = String(building.key || '').replace(/^.*:/s, ''),
    french = language === 'fr'
  if (/^mageGuild\d+$/.test(key)) return french ? 'Guilde' : 'Mage guild'

  const dwelling = key.match(/^dwelling(?:Up\d?)?Lvl(\d+)$/)
  if (dwelling) return (french ? 'Troupes ' : 'Troops ') + dwelling[1]

  if (faction === 'goonk') {
    if (key === 'special1') return french ? 'Phare' : 'Lighthouse'

    if (key === 'special2') return french ? 'Écuries' : 'Stables'

    if (key === 'special3') return french ? 'Taverne' : 'Tavern'
  }

  return genericNames[key]?.[french ? 1 : 0] || building.name || key
}

const intersects = (first: Rect, second: Rect): boolean =>
  first.x < second.x + second.w &&
  second.x < first.x + first.w &&
  first.y < second.y + second.h &&
  second.y < first.y + first.h

const contains = (outer: Rect, inner: Rect): boolean =>
  outer.x <= inner.x &&
  outer.y <= inner.y &&
  outer.x + outer.w >= inner.x + inner.w &&
  outer.y + outer.h >= inner.y + inner.h

const estimatedWidth: MeasureText = (text) => text.length * 4.7

export function wrapTownBuildingLabel(
  text: unknown,
  width: number,
  measure: MeasureText = estimatedWidth,
): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of String(text).split(/\s+/)) {
    const next = line ? line + ' ' + word : word
    if (measure(next) <= width) {
      line = next
      continue
    }

    if (line) {
      lines.push(line)
      line = ''
    }

    if (measure(word) <= width) {
      line = word
      continue
    }

    line = word
  }

  if (line) lines.push(line)

  return lines.length ? lines : ['']
}

function measureCells<Building extends PreparedSprite>(
  records: readonly Building[],
  factor: number,
  measureText: MeasureText,
): Cell<Building>[] {
  return records.map((building, index) => {
    const spriteWidth = building.w * factor,
      spriteHeight = building.h * factor,
      width = Math.ceil(
        Math.max(
          60,
          spriteWidth,
          ...building.layoutLabels.flatMap((label) =>
            label.split(/\s+/).map((word) => measureText(word) + 6),
          ),
        ),
      ),
      labelLines = wrapTownBuildingLabel(
        building.label,
        width - 6,
        measureText,
      ),
      labelHeight =
        Math.max(
          ...building.layoutLabels.map(
            (label) =>
              wrapTownBuildingLabel(label, width - 6, measureText).length,
          ),
        ) *
          12 +
        2

    return {
      building,
      index,
      spriteWidth,
      spriteHeight,
      labelLines,
      labelHeight,
      w: width + gap,
      h: Math.ceil(Math.max(48, spriteHeight + labelHeight)) + gap,
    }
  })
}

function cellSize(strategy: number, { h: height, w: width }: Cell<unknown>) {
  if (strategy === 1) return width * height

  return strategy === 2 ? height : Math.max(width, height)
}

const compareCells =
  (strategy: number) =>
  (first: Cell<unknown>, second: Cell<unknown>): number =>
    cellSize(strategy, second) - cellSize(strategy, first) ||
    first.index - second.index

function findPosition(
  free: readonly Rect[],
  item: Cell<unknown>,
  strategy: number,
): Rect | null {
  let best: (Rect & { readonly score: number }) | null = null
  for (const rect of free) {
    if (item.w > rect.w || item.h > rect.h) continue

    const short = Math.min(rect.w - item.w, rect.h - item.h),
      long = Math.max(rect.w - item.w, rect.h - item.h)
    const score =
      strategy === 3 ? rect.w * rect.h - item.w * item.h : short * 1000 + long
    if (!best || score < best.score)
      best = { x: rect.x, y: rect.y, w: item.w, h: item.h, score }
  }

  return best
}

function remainingSpace(free: readonly Rect[], best: Rect): Rect[] {
  const next: Rect[] = []
  for (const rect of free) {
    if (!intersects(rect, best)) {
      next.push(rect)
      continue
    }

    if (best.x > rect.x) next.push({ ...rect, w: best.x - rect.x })

    if (best.x + best.w < rect.x + rect.w)
      next.push({
        ...rect,
        x: best.x + best.w,
        w: rect.x + rect.w - best.x - best.w,
      })

    if (best.y > rect.y) next.push({ ...rect, h: best.y - rect.y })

    if (best.y + best.h < rect.y + rect.h)
      next.push({
        ...rect,
        y: best.y + best.h,
        h: rect.y + rect.h - best.y - best.h,
      })
  }

  return next.filter(
    (rect, index) =>
      !next.some(
        (other, position) =>
          index !== position &&
          contains(other, rect) &&
          other.w * other.h > rect.w * rect.h,
      ),
  )
}

function pack<Building extends PreparedSprite>(
  width: number,
  height: number,
  records: readonly Building[],
  factor: number,
  strategy: number,
  measure: MeasureText | null | undefined,
): (Building & Placement)[] | null {
  const placed: (Building & Placement)[] = []
  let free: Rect[] = [{ x: 2, y: 2, w: width - 4, h: height - 4 }]
  const cells = measureCells(records, factor, measure || estimatedWidth).sort(
    compareCells(strategy),
  )
  for (const item of cells) {
    const best = findPosition(free, item, strategy)
    if (!best) return null

    free = remainingSpace(free, best)
    const hit = { x: best.x, y: best.y, w: item.w - gap, h: item.h - gap }
    placed.push({
      ...item.building,
      x: hit.x + (hit.w - item.spriteWidth) / 2,
      y: hit.y + (hit.h - item.labelHeight - item.spriteHeight) / 2,
      w: item.spriteWidth,
      h: item.spriteHeight,
      hit,
      labelHeight: item.labelHeight,
      labelLines: item.labelLines,
      _order: item.index,
    })
  }

  return placed.sort((first, second) => first._order - second._order)
}

export function denseTownBuildings<Building extends TownBuildingSprite>(
  width: number,
  height: number,
  buildings: readonly Building[],
  faction: string,
  language = 'en',
  measure?: MeasureText | null,
): PackedTownBuilding<Building>[] {
  const records = buildings.map((building) => {
    const crop = townBuildingCrops[faction]?.[building.artKey],
      scale = crop ? Math.min(1 / crop[2], 1 / crop[3]) : 1,
      label = townBuildingLabel(building, faction, language),
      layoutLabels = [
        ...new Set([
          ...(
            building.layoutLabels ||
            ['en', 'fr'].map((locale) =>
              localizedTownBuildingName(building, faction, locale),
            )
          ).filter(Boolean),
          label,
        ]),
      ]

    return {
      ...building,
      crop,
      w: crop ? building.w * crop[2] * scale : building.w,
      h: crop ? building.h * crop[3] * scale : building.h,
      label,
      layoutLabels,
    }
  })
  for (const factor of scaleFactors) {
    for (let strategy = 0; strategy < 4; strategy++) {
      const result = pack(width, height, records, factor, strategy, measure)
      if (result) return result
    }
  }

  return records
}
