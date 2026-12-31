import { battlePicturesOf, troopOf } from './battle-relief-reading.mjs'
import { aimedTroops } from './battle-aim-troops.mjs'
import { createSiegeReading } from './battle-siege-reading.mjs'
import { createBattleWatch } from './battle-relief-watch.mjs'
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
function createOpeningWait() {
  let since
  function forget() {
    since = undefined
  }
  function next() {
    const moment = performance.now()
    since ??= moment
    const view = moment - since < LONGEST_WAIT ? 'loading' : 'flat'
    return { view }
  }
  return { forget, next }
}
function readingOf(
  { sprites, fighting, isWide },
  pictures,
  { marks, sight, duel, isFacingRight = true },
) {
  const troops = sprites.map(troopOf)
  const kept = fighting.map(String)
  const shown = duel
    ? aimedTroops(troops, duel, isFacingRight)
    : { troops, kept }
  return { ...pictures, ...shown, marks, sight, isWide }
}
function createOpening(load) {
  return async (request, { isWanted, ...place }) => {
    const { openReliefBattle } = await load()
    return isWanted() ? openReliefBattle({ ...request, ...place }) : undefined
  }
}
export function createBattleRelief(load = loadBattles) {
  let quality = reliefQualityIn(reliefPreferences(), 'battle')
  const watch = createBattleWatch()
  let scene
  let reading
  let unseen = 0
  const wait = createOpeningWait()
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
      watch.rest()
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
    watch.forget()
    if (quality) {
      host.prepare(HOST_NAME, { quality, read })
    }
  }
  function follow(view) {
    const pictures = battlePicturesOf(view, fort.read(view.state, view.isWide))
    if (!quality || !pictures) {
      host.rest()
      watch.rest()
      return { view: 'flat' }
    }
    scene = view.scene
    reading = readingOf(view, pictures, watch.follow(view, pictures.siege))
    unseen = 0
    host.prepare(HOST_NAME, { quality, read })
    host.show(view.width, view.height)
    const placement = host.shownView()?.place(reading.troops, view)
    if (!placement) {
      return wait.next()
    }
    wait.forget()
    watch.approach(view, placement)
    return { view: 'relief', placement }
  }
  function isWanted() {
    return quality !== undefined
  }
  return { warm, isWanted, follow }
}
