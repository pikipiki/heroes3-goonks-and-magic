import { gameDate } from './game-calendar.mjs'
import {
  RELIEF_PREFERENCE_EVENT,
  reliefPreferences,
  reliefQualityIn,
} from './relief-preferences.mjs'
import { createTownReliefHost } from './town-relief-host.mjs'
const RELIEF_FACTION = 'castle'
const MIDWEEK = 3
function loadCastle() {
  return import('./relief/town/castle-town.mjs')
}
function readingOf({ buildings, day: gameDay, hovered }) {
  const weekday = gameDate(gameDay)?.weekday ?? MIDWEEK
  return { buildings, weekday, hovered }
}
function isSamePlace(first, second) {
  const { width, height, buildings } = first
  const isSameSize = width === second.width && height === second.height
  return isSameSize && buildings === second.buildings
}
export function createTownRelief({ root, measure, load = loadCastle }) {
  let quality = reliefQualityIn(reliefPreferences(), 'town')
  let hasFailed = false
  let placedFor
  let placed
  function onFailure() {
    hasFailed = true
  }
  const host = createTownReliefHost({
    root,
    load,
    onFailure,
  })
  function changePreference() {
    quality = reliefQualityIn(reliefPreferences(), 'town')
    hasFailed = false
    host.close()
  }
  function place(view) {
    const { width, height, buildings } = view
    const town = host.shownTown()
    const isPlaced = placedFor !== undefined && isSamePlace(placedFor, view)
    if (town && !isPlaced) {
      placedFor = view
      placed = town.place(buildings, { width, height, measure })
    }
    return town ? placed : undefined
  }
  let reading = {
    buildings: [],
    weekday: MIDWEEK,
    hovered: undefined,
  }
  globalThis.addEventListener(RELIEF_PREFERENCE_EVENT, changePreference)
  function follow(view) {
    const isPossible = !hasFailed && view.faction === RELIEF_FACTION
    if (!quality || !isPossible) {
      host.close()
      return undefined
    }
    reading = readingOf(view)
    host.resize(view.width, view.height)
    if (!host.isOpen()) {
      void host.open(quality, () => reading)
    }
    return place(view)
  }
  return {
    release: host.close,
    follow,
  }
}
