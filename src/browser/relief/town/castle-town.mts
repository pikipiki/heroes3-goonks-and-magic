import { townBuildingArt } from '../../town/building-art.mjs'
import { eighthTownArt } from '../../town/eighth/building-art.mjs'
import { openReliefScreen } from '../graphics/relief-screen.mjs'
import { CASTLE_SCENERY } from './castle-scenery.mjs'
import { followDrag } from './drag-view.mjs'
import { createTownPainter } from './town-painter.mjs'
import { placeTargets } from './town-places.mjs'
import type {
  CastleTown,
  CastleTownOptions,
  NamedBuilding,
  PlacedTargets,
  TownPlacedTarget,
} from '../contracts/town.types.mjs'
import type {
  ReliefGraphics,
  ReliefLeave,
  ReliefPainter,
} from '../contracts/graphics.types.mjs'
import type { PictureArea } from '../contracts/relief.types.mjs'
import type { TownFiles } from './town-pictures.types.mjs'

const CALM_SCREEN = '(prefers-reduced-motion: reduce)'
const EIGHTH_DWELLING = /^dwelling(?:Up)?Lvl8$/u

function addressOf(path: string): string {
  return new URL(path, import.meta.url).href
}

function buildingAddress(artKey: string): string {
  const eighth = EIGHTH_DWELLING.test(artKey) ? eighthTownArt.castle : undefined

  return eighth
    ? addressOf(`../../town/eighth/${eighth.file}`)
    : addressOf(`../../town/castle/structures/${artKey}.webp`)
}

function scenery(name: string): string {
  return addressOf(`../castle/${name}`)
}

const FILES: TownFiles = {
  portrait: addressOf('../../town/castle/portrait-v1.webp'),
  scenery,
  building: buildingAddress,
}

function areaOf(artKey: string): PictureArea | undefined {
  const artwork = EIGHTH_DWELLING.test(artKey)
    ? eighthTownArt.castle
    : townBuildingArt.castle?.[artKey]

  return artwork && { x: 0, y: 0, w: artwork.width, h: artwork.height }
}

function placeBuildings<Building extends NamedBuilding>(
  buildings: readonly Building[],
  size: PlacedTargets,
): readonly (Building & TownPlacedTarget)[] {
  const areas = new Map<string, PictureArea>()

  for (const { artKey } of buildings) {
    const area = areaOf(artKey)

    if (area) {
      areas.set(artKey, area)
    }
  }

  return placeTargets(buildings, size, CASTLE_SCENERY, areas)
}

export function openCastleTown({
  host,
  quality,
  read,
  onShown,
  onLeave,
}: CastleTownOptions): CastleTown | undefined {
  const listeners = new AbortController()
  const isCalm = globalThis.matchMedia(CALM_SCREEN).matches

  function prepare(graphics: ReliefGraphics): Promise<ReliefPainter> {
    return createTownPainter(graphics, {
      files: FILES,
      scenery: CASTLE_SCENERY,
      read,
      isCalm,
    })
  }

  function leave(reason: ReliefLeave): void {
    listeners.abort()
    onLeave(reason)
  }

  const session = openReliefScreen({
    host,
    quality,
    onShown,
    onLeave: leave,
    prepare,
  })

  if (!session) {
    return undefined
  }

  followDrag(host, session.push, listeners.signal)

  const { close: closeSession } = session

  function close(): void {
    listeners.abort()
    closeSession()
  }

  return {
    place: placeBuildings,
    close,
  }
}
