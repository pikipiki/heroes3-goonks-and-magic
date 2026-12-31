import { createBattleReliefMarks } from './battle-relief-marks.mjs'
import { battlePicturesOf, troopOf } from './battle-relief-reading.mjs'
import { createBattleScenery } from './battle-scenery.mjs'
import { createSiegeReading } from './battle-siege-reading.mjs'
import { createBattleZoom } from './battle-relief-zoom.mjs'
import {
  RELIEF_PREFERENCE_EVENT,
  reliefPreferences,
  reliefQualityIn,
} from './relief-preferences.mjs'
import { createReliefHost } from './relief-host.mjs'
const LONGEST_WAIT = 1500
const FORGOTTEN_AFTER = 20
const HOST_NAME = 'battle'
function loadBattles() {
  return import('./relief/battle/relief-battle.mjs')
}
function showsFighters({ width, height, fighting }, { areas }) {
  const names = new Set(fighting.map(String))
  const fighters = areas.filter(({ name }) => names.has(name))
  return fighters.every(({ left, right, top: upper, bottom }) => {
    const isAcross = left >= 0 && right <= width
    const isUpright = upper >= 0 && bottom <= height
    return isAcross && isUpright
  })
}
function createOpeningWait({ giveUp, resume }) {
  let since
  function forget() {
    since = undefined
    resume()
  }
  function next() {
    const moment = performance.now()
    since ??= moment
    const view = moment - since < LONGEST_WAIT ? 'loading' : 'flat'
    if (view === 'flat') {
      giveUp()
    }
    return { view }
  }
  return { forget, next }
}
function readingOf(
  { sprites, fighting, state, selected, isWide },
  pictures,
  marksOf,
  zoom,
  scenery,
) {
  const troops = sprites.map(troopOf)
  const kept = fighting.map(String)
  const marks = marksOf(state, selected)
  return { ...pictures, troops, kept, marks, zoom, isWide, scenery }
}
function createCloserView(zoom) {
  let closeStack
  function forget() {
    closeStack = undefined
  }
  function follow(view, placement) {
    const { width, height, state, isClose } = view
    if (view.isActing && !showsFighters(view, placement)) {
      zoom.showWhole()
    }
    const wanted = isClose ? state.activeStack : undefined
    if (wanted === closeStack) {
      return
    }
    closeStack = wanted
    const active = state.battleUnits?.find(({ stackId }) => stackId === wanted)
    if (isClose && active) {
      const place = placement.project(active)
      const across = (place.x / width) * 2 - 1
      const upward = 1 - (place.y / height) * 2
      zoom.approach({ x: across, y: upward })
    } else {
      zoom.showWhole()
    }
  }
  return { forget, follow }
}
function createOpening(load) {
  return async (request, { isWanted, ...place }) => {
    const { openReliefBattle } = await load()
    return isWanted() ? openReliefBattle({ ...request, ...place }) : undefined
  }
}
export function createBattleRelief(load = loadBattles) {
  let quality = reliefQualityIn(reliefPreferences(), 'battle')
  const zoom = createBattleZoom()
  let marks
  let scene
  let reading
  let unseen = 0
  const closer = createCloserView(zoom)
  const scenery = createBattleScenery()
  const wait = createOpeningWait(scenery)
  const fort = createSiegeReading()
  function read() {
    unseen += 1
    if (unseen > FORGOTTEN_AFTER) {
      queueMicrotask(host.rest)
      return undefined
    }
    return reading
  }
  function onFailure() {
    quality = undefined
  }
  function attach(element) {
    scene?.before(element)
  }
  function onView(view) {
    if (view === 'none') {
      reading = undefined
    }
  }
  const host = createReliefHost({
    className: 'battle-relief',
    attach,
    open: createOpening(load),
    onView,
    onFailure,
  })
  function changePreference() {
    quality = reliefQualityIn(reliefPreferences(), 'battle')
    host.close()
  }
  globalThis.window?.addEventListener(RELIEF_PREFERENCE_EVENT, changePreference)
  function warm() {
    wait.forget()
    fort.forget()
    scenery.close()
    zoom.reset()
    closer.forget()
    if (quality) {
      host.prepare(HOST_NAME, { quality, read })
    }
  }
  function follow(view) {
    const pictures = battlePicturesOf(view, fort.read(view.state, view.isWide))
    if (!quality || !pictures) {
      host.rest()
      scenery.close()
      return { view: 'flat' }
    }
    marks ??= createBattleReliefMarks()
    scene = view.scene
    zoom.follow(scene)
    const objects = scenery.read(view.isWide)
    reading = readingOf(view, pictures, marks, zoom.next(), objects)
    unseen = 0
    host.prepare(HOST_NAME, { quality, read })
    host.show(view.width, view.height)
    const placement = host.shownView()?.place(reading.troops, view)
    if (!placement) {
      return wait.next()
    }
    wait.forget()
    closer.follow(view, placement)
    return { view: 'relief', placement }
  }
  function isWanted() {
    return quality !== undefined
  }
  return { warm, isWanted, follow }
}
