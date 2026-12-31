import { gameDate } from './game-calendar.mjs'
import {
  RELIEF_PREFERENCE_EVENT,
  reliefPreferences,
  reliefQualityIn,
} from './relief-preferences.mjs'
import { createReliefHost } from './relief-host.mjs'
import { required } from './required-value.mjs'
const RELIEF_FACTIONS = new Set([
  'castle',
  'rampart',
  'tower',
  'inferno',
  'necropolis',
  'dungeon',
  'stronghold',
  'fortress',
  'conflux',
  'goonk',
])
const LAST_TOWN = 'heroes-goonk.relief-last-town'
const FIRST_TOWN = 'castle'
const MIDWEEK = 3
const FLAT_WAIT = 350
const RELIEF_WAIT = 1500
function loadTowns() {
  return import('./relief/town/relief-town.mjs')
}
export function townOpeningWait({ mode }) {
  const quality = reliefQualityIn(reliefPreferences(), 'town')
  const isReliefTown = mode === 'town' && quality !== undefined
  return isReliefTown ? RELIEF_WAIT : FLAT_WAIT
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
function createPlacement(measure) {
  let placedFor
  let placed = []
  return (town, view) => {
    const { width, height, buildings } = view
    if (!placedFor || !isSamePlace(placedFor, view)) {
      placedFor = view
      placed = town.place(buildings, { width, height, measure })
    }
    return placed
  }
}
function announceTownView(root, view) {
  if (view === 'none') {
    delete root.dataset.townView
  } else {
    root.dataset.townView = view
  }
}
function createOpening(load) {
  return async (request, { isWanted, ...place }) => {
    const { openReliefTown } = await load()
    return isWanted() ? openReliefTown({ ...request, ...place }) : undefined
  }
}
export function createTownRelief({ root, measure, load = loadTowns }) {
  const place = createPlacement(measure)
  let quality = reliefQualityIn(reliefPreferences(), 'town')
  let isWarm = false
  let shownFaction
  let reading = {
    buildings: [],
    weekday: MIDWEEK,
    hovered: undefined,
  }
  function read() {
    return reading
  }
  function onFailure() {
    quality = undefined
  }
  function attach(host) {
    required(root.querySelector('.mobile-play'), 'game area').append(host)
  }
  function onView(view) {
    announceTownView(root, view)
  }
  const host = createReliefHost({
    className: 'town-relief',
    attach,
    open: createOpening(load),
    onView,
    onFailure,
  })
  function changePreference() {
    quality = reliefQualityIn(reliefPreferences(), 'town')
    isWarm = false
    host.close()
  }
  globalThis.addEventListener(RELIEF_PREFERENCE_EVENT, changePreference)
  function open(faction) {
    if (!quality || !RELIEF_FACTIONS.has(faction)) {
      return 'flat'
    }
    isWarm = true
    const isReady = host.prepare(faction, { faction, quality, read })
    return isReady ? 'ready' : 'loading'
  }
  function warm() {
    if (!isWarm) {
      open(localStorage.getItem(LAST_TOWN) ?? FIRST_TOWN)
    }
  }
  function prepare(view) {
    reading = readingOf(view)
    return open(view.faction)
  }
  function follow(view) {
    const { faction, width, height } = view
    if (prepare(view) === 'flat') {
      host.rest()
      return undefined
    }
    if (shownFaction !== faction) {
      shownFaction = faction
      localStorage.setItem(LAST_TOWN, faction)
    }
    host.show(width, height)
    const town = host.shownView()
    return town && place(town, view)
  }
  return {
    warm,
    prepare,
    release: host.rest,
    close: host.close,
    follow,
  }
}
