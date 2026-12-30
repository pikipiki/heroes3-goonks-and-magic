import { townBuildingArt } from '../../town/building-art.mjs'
import { eighthTownArt } from '../../town/eighth/building-art.mjs'
import { openReliefScreen } from '../graphics/relief-screen.mjs'
import { CASTLE_SCENERY } from './castle-scenery.mjs'
import { followDrag } from './drag-view.mjs'
import { createTownPainter } from './town-painter.mjs'
import { placeTargets } from './town-places.mjs'
const CALM_SCREEN = '(prefers-reduced-motion: reduce)'
const EIGHTH_DWELLING = /^dwelling(?:Up)?Lvl8$/u
function addressOf(path) {
  return new URL(path, import.meta.url).href
}
function buildingAddress(artKey) {
  const eighth = EIGHTH_DWELLING.test(artKey) ? eighthTownArt.castle : undefined
  return eighth
    ? addressOf(`../../town/eighth/${eighth.file}`)
    : addressOf(`../../town/castle/structures/${artKey}.webp`)
}
function scenery(name) {
  return addressOf(`../castle/${name}`)
}
const FILES = {
  portrait: addressOf('../../town/castle/portrait-v1.webp'),
  scenery,
  building: buildingAddress,
}
function areaOf(artKey) {
  const artwork = EIGHTH_DWELLING.test(artKey)
    ? eighthTownArt.castle
    : townBuildingArt.castle?.[artKey]
  return artwork && { x: 0, y: 0, w: artwork.width, h: artwork.height }
}
function placeBuildings(buildings, size) {
  const areas = new Map()
  for (const { artKey } of buildings) {
    const area = areaOf(artKey)
    if (area) {
      areas.set(artKey, area)
    }
  }
  return placeTargets(buildings, size, CASTLE_SCENERY, areas)
}
export function openCastleTown({ host, quality, read, onShown, onLeave }) {
  const listeners = new AbortController()
  const isCalm = globalThis.matchMedia(CALM_SCREEN).matches
  function prepare(graphics) {
    return createTownPainter(graphics, {
      files: FILES,
      scenery: CASTLE_SCENERY,
      read,
      isCalm,
    })
  }
  function leave(reason) {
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
  function close() {
    listeners.abort()
    closeSession()
  }
  return {
    place: placeBuildings,
    close,
  }
}
