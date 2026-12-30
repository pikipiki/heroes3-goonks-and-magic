import type { CastleTown, CastleTownOptions } from '../contracts/town.types.mjs'
import { townBuildingArt } from '../../town/building-art.mjs'
import { eighthTownArt } from '../../town/eighth/building-art.mjs'
import type { PictureArea } from '../contracts/relief.types.mjs'
import { openReliefScreen } from '../graphics/relief-screen.mjs'
import { CASTLE_SCENERY } from './castle-scenery.mjs'
import { followDrag } from './drag-view.mjs'
import { createTownPainter } from './town-painter.mjs'
import type { TownFiles } from './town-pictures.mjs'
import { placeTargets } from './town-places.mjs'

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

const FILES: TownFiles = {
  portrait: addressOf('../../town/castle/portrait-v1.webp'),
  scenery: (name) => addressOf(`../castle/${name}`),
  building: buildingAddress,
}

function areaOf(artKey: string): PictureArea | undefined {
  const art = EIGHTH_DWELLING.test(artKey)
    ? eighthTownArt.castle
    : townBuildingArt.castle?.[artKey]

  return art && { x: 0, y: 0, w: art.width, h: art.height }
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
  const session = openReliefScreen({
    host,
    quality,
    onShown,
    onLeave: (reason) => {
      listeners.abort()
      onLeave(reason)
    },
    prepare: (graphics) =>
      createTownPainter(graphics, {
        files: FILES,
        scenery: CASTLE_SCENERY,
        read,
        isCalm,
      }),
  })

  if (!session) {
    return undefined
  }

  followDrag(host, session.push, listeners.signal)

  return {
    place: (buildings, size) => {
      const areas = new Map<string, PictureArea>()

      for (const { artKey } of buildings) {
        const area = areaOf(artKey)

        if (area) {
          areas.set(artKey, area)
        }
      }

      return placeTargets(buildings, size, CASTLE_SCENERY, areas)
    },
    close: () => {
      listeners.abort()
      session.close()
    },
  }
}
