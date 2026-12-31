import { orderCodes } from './engine/order-codes.mjs'
const adapted = new Set([
  'map',
  'battle',
  'hero',
  'spellbook',
  'fort',
  'recruit',
  'creature',
  'town',
  'campaign-scenario',
  'market',
  'hero-exchange',
  'dialog',
])
const USUAL_WAIT = 350
const spellbookSlot = 17
const openingOrders = new Set([
  orderCodes.cancel,
  orderCodes.openTown,
  orderCodes.constructBuilding,
  orderCodes.openDwelling,
  orderCodes.closeRecruitment,
  orderCodes.openBuilding,
  orderCodes.inspectTroop,
  orderCodes.inspectCreature,
  orderCodes.closeCreature,
  orderCodes.selectSpell,
  orderCodes.openFort,
  orderCodes.openHero,
  orderCodes.closeHero,
  orderCodes.inspectTavernHero,
  orderCodes.closeMarket,
  orderCodes.openCommander,
  orderCodes.recruitHero,
  orderCodes.finishExchange,
])
export function opensMobileWindow(action, value = 0) {
  return (
    openingOrders.has(action) ||
    (action === orderCodes.aimSpell && value === 0) ||
    (action === orderCodes.pressArtifact && value === spellbookSlot)
  )
}
export function creaturePreviewsReady(state, rects) {
  if (!['creature', 'recruit', 'fort'].includes(state.mode)) return true
  let units = state.previewUnits || []
  if (state.mode === 'fort') {
    if (!Number.isInteger(state.fortSelectedId)) return true
    const selected = units.findLast((unit) => unit.id === state.fortSelectedId)
    if (!selected) return false
    units = [selected]
  }
  return units.every(
    (unit) => !unit.previewAtlas || rects?.has(unit.previewKey ?? unit.id),
  )
}
function usualWait() {
  return USUAL_WAIT
}
export function createHeroTransition(
  apply,
  {
    now = () => performance.now(),
    timeout = 2000,
    ready = () => true,
    longestWait = usualWait,
  } = {},
) {
  let pending = null
  let frames = 0
  let waiting = null
  let pendingUntil = 0
  return {
    begin(currentMode) {
      if (!waiting) waiting = { mode: currentMode, until: now() + timeout }
    },
    receive(next, currentMode) {
      if (
        waiting &&
        !next.openTownHall &&
        next.mode === waiting.mode &&
        now() < waiting.until
      )
        return
      waiting = null
      if (
        !next.openTownHall &&
        adapted.has(next.mode) &&
        (currentMode !== next.mode || !ready(next))
      ) {
        if (pending?.mode !== next.mode) {
          frames = 0
          pendingUntil = now() + Math.min(timeout, longestWait(next))
        }
        pending = next
        return
      }
      pending = null
      frames = 0
      apply(next)
    },
    frame() {
      if (waiting) {
        if (now() < waiting.until) return true
        waiting = null
      }
      if (!pending) return false
      const timedOut = now() >= pendingUntil
      if (!timedOut && !ready(pending)) {
        frames = 0
        return true
      }
      if (++frames < 2 && !timedOut) return true
      const next = pending
      pending = null
      frames = 0
      apply(next)
      return false
    },
    get pending() {
      return !!pending || !!waiting
    },
  }
}
