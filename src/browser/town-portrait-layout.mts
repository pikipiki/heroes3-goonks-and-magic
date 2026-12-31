import { buildingSizes } from './town-building-sizes.mjs'
import type { Rect } from './town-building-layout.mjs'
import { townBuildingArt } from './town/building-art.mjs'
import type { SpriteDimensions } from './town/building-art.mjs'
import { eighthTownArt } from './town/eighth/building-art.mjs'
import { TOWN_SITES } from './town-portrait-sites.mjs'
import { required } from './required-value.mjs'

export interface TownCreature {
  readonly id: number
  readonly level?: number
  readonly variant?: number
}

export interface TownBuilding {
  readonly id: number
  readonly key?: string | undefined
  readonly name?: string
  readonly built?: boolean
  readonly baseId?: number | undefined
  readonly upgradeId?: number
  readonly unlocksCreature?: TownCreature | null
}

export interface TownState {
  readonly mode?: string
  readonly townFaction?: string | undefined
  readonly day?: unknown
  readonly buildings?: readonly TownBuilding[] | undefined
  readonly recruits?: readonly TownCreature[]
}

export interface PlacedTownBuilding extends TownBuilding, Rect {
  readonly key: string
  readonly artKey: string
  readonly site: string
  readonly hit: Rect
}

type Catalog = Readonly<Record<string, SpriteDimensions>>

const familyOrder = [
  'fort',
  'mageGuild1',
  'grail',
  'villageHall',
  'marketplace',
  'blacksmith',
  ...Array.from({ length: 8 }, (_level, index) => `dwellingLvl${index + 1}`),
]

export const localKey = (building: { readonly key?: string | undefined }) =>
  String(building.key || '').replace(/^.*:/s, '')

const clamp = (value: number, limit: number) =>
  Math.max(0, Math.min(limit, value))

function goonkArtKey(key: string) {
  if (buildingSizes[key]) return key

  const firstUpgrade = key.replace(/Up[23]/, 'Up')
  if (buildingSizes[firstUpgrade]) return firstUpgrade

  return key === 'mageGuild5' ? 'mageGuild4' : key
}

export function townPortraitBuildings(
  width: number,
  height: number,
  buildings: readonly TownBuilding[] = [],
): PlacedTownBuilding[] {
  return TOWN_SITES.flatMap(
    ([site, variants, centerX, baseline, maximumWidth, maximumHeight]) => {
      const building = [...variants]
        .reverse()
        .map((key) =>
          buildings.find((item) => item.built && localKey(item) === key),
        )
        .find(Boolean)
      if (!building) return []

      const key = localKey(building)
      const artKey = goonkArtKey(key)
      const [spriteWidth, spriteHeight] = buildingSizes[artKey] || [90, 100]
      const rowHeight =
        height < 480 && site === 'dwelling4' ? 0.13 : maximumHeight
      const scale = Math.min(
        (width * maximumWidth) / spriteWidth,
        (height * rowHeight) / spriteHeight,
      )
      const shownWidth = spriteWidth * scale
      const shownHeight = spriteHeight * scale
      const left = clamp(width * centerX - shownWidth / 2, width - shownWidth)
      const top = clamp(height * baseline - shownHeight, height - shownHeight)
      const hitWidth = Math.max(44, shownWidth)
      const hitHeight = Math.max(44, shownHeight)

      return [
        {
          ...building,
          key,
          artKey,
          site,
          x: left,
          y: top,
          w: shownWidth,
          h: shownHeight,
          hit: {
            x: clamp(left + shownWidth / 2 - hitWidth / 2, width - hitWidth),
            y: clamp(top + shownHeight / 2 - hitHeight / 2, height - hitHeight),
            w: hitWidth,
            h: hitHeight,
          },
        },
      ]
    },
  )
}

function catalogOf(
  faction: string,
  buildings: readonly TownBuilding[],
): Catalog {
  const catalog = { ...townBuildingArt[faction] }
  const eighth = eighthTownArt[faction]
  if (eighth && buildings.some((item) => localKey(item) === 'dwellingLvl8')) {
    catalog.dwellingLvl8 = eighth
    catalog.dwellingUpLvl8 = eighth
  }

  return catalog
}

function createFamilies(buildings: readonly TownBuilding[]) {
  const byId = new Map<number | undefined, TownBuilding>(
    buildings.map((building) => [building.id, building]),
  )
  const families = new Map<string, TownBuilding[]>()
  for (const building of buildings) {
    const key = localKey(byId.get(building.baseId) || building)
    families.set(key, [...(families.get(key) ?? []), building])
  }

  const depth = (building: TownBuilding) => {
    const seen = new Set<number>()
    let current: TownBuilding | undefined = building
    while (current && Number(current.upgradeId) >= 0 && !seen.has(current.id)) {
      seen.add(current.id)
      current = byId.get(current.upgradeId)
    }

    return seen.size
  }

  return { families, depth }
}

function compareFamilies(first: string, second: string) {
  const rank = (key: string) => {
    const index = familyOrder.indexOf(key)

    return index < 0 ? 100 : index
  }

  return rank(first) - rank(second) || first.localeCompare(second)
}

function createCells(
  width: number,
  height: number,
  count: number,
  minimumRowHeight: number,
) {
  const topHeight = Math.min(height * 0.25, Math.max(60, height * 0.21))
  const remaining = height - topHeight - 8
  const maximumRows = minimumRowHeight
    ? Math.max(1, Math.floor(remaining / minimumRowHeight))
    : Infinity
  const columns = Math.max(4, Math.ceil((count - 3) / maximumRows))
  const rows = Math.max(1, Math.ceil((count - 3) / columns))
  const rowHeight = remaining / rows
  const topCells = [
    { x: width * 0.25, w: width * 0.5 },
    { x: width * 0.01, w: width * 0.22 },
    { x: width * 0.77, w: width * 0.22 },
  ]

  return (index: number): Rect => {
    const top = topCells[index]
    if (top) return { ...top, y: 4, h: topHeight - 5 }

    const position = index - 3

    return {
      x: ((position % columns) * width) / columns + 3,
      y: topHeight + Math.floor(position / columns) * rowHeight,
      w: width / columns - 6,
      h: rowHeight - 3,
    }
  }
}

function placeInCell(
  cell: Rect,
  sprite: SpriteDimensions,
  width: number,
  height: number,
) {
  const scale = Math.min(
    1.5,
    cell.w / sprite.width,
    (cell.h - 5) / sprite.height,
  )
  const shownWidth = sprite.width * scale
  const shownHeight = sprite.height * scale
  const hitWidth = Math.max(44, cell.w)
  const hitHeight = Math.max(44, cell.h)

  return {
    x: cell.x + (cell.w - shownWidth) / 2,
    y: cell.y + cell.h - shownHeight,
    w: shownWidth,
    h: shownHeight,
    hit: {
      x: clamp(cell.x + (cell.w - hitWidth) / 2, width - hitWidth),
      y: clamp(cell.y + (cell.h - hitHeight) / 2, height - hitHeight),
      w: hitWidth,
      h: hitHeight,
    },
  }
}

function shownBuilding(
  family: string,
  records: readonly TownBuilding[],
  depth: (building: TownBuilding) => number,
) {
  const [shown] = records
    .filter(
      (item) =>
        item.built &&
        (!family.startsWith('dwelling') ||
          localKey(item).startsWith('dwelling')),
    )
    .sort(
      (first, second) =>
        depth(second) - depth(first) ||
        (family === 'dwellingLvl8'
          ? first.id - second.id
          : second.id - first.id),
    )

  return shown
}

export function factionPortraitBuildings(
  width: number,
  height: number,
  buildings: readonly TownBuilding[],
  faction: string,
  { minimumRowHeight = 0 }: { readonly minimumRowHeight?: number } = {},
): PlacedTownBuilding[] {
  if (faction === 'goonk')
    return townPortraitBuildings(width, height, buildings)

  const catalog = catalogOf(faction, buildings)
  const { families, depth } = createFamilies(buildings)
  const shownFamilies = [...families]
    .filter(([, records]) => records.some((item) => catalog[localKey(item)]))
    .sort(([first], [second]) => compareFamilies(first, second))
  const cellAt = createCells(
    width,
    height,
    shownFamilies.length,
    minimumRowHeight,
  )

  return shownFamilies.flatMap(([family, records], index) => {
    const building = shownBuilding(family, records, depth)
    if (!building) return []

    const key = localKey(building)
    const artKey = required(
      [
        key,
        ...records
          .sort((first, second) => depth(second) - depth(first))
          .map(localKey),
        key.replace('Up2', 'Up'),
        key.replace(/Up2|Up/g, ''),
      ].find((name) => catalog[name]),
      `portrait art for ${key}`,
    )
    const sprite = required(catalog[artKey], `portrait art ${artKey}`)
    const placement = placeInCell(cellAt(index), sprite, width, height)

    return [{ ...building, key, artKey, site: family, ...placement }]
  })
}
