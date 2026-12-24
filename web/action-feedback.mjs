import { orderCodes } from './engine/order-codes.mjs'
import { startWait } from './timed-wait.mjs'
const startLimit = 90000
const actionLimit = 15000
const startedModes = new Set(['map', 'town', 'battle', 'dialog'])
const slowActions = new Set([
  orderCodes.openTown,
  orderCodes.constructBuilding,
  orderCodes.openNewGame,
  orderCodes.startGame,
  orderCodes.openSavedGames,
  orderCodes.chooseMap,
  orderCodes.chooseSave,
  orderCodes.openDwelling,
  orderCodes.confirmRecruitment,
  orderCodes.openBuilding,
  orderCodes.inspectTroop,
  orderCodes.inspectCreature,
  orderCodes.openCampaigns,
  orderCodes.setRandomMap,
  orderCodes.selectSpell,
  orderCodes.turnSpellPage,
  orderCodes.chooseSpellSchool,
  orderCodes.chooseCampaign,
  orderCodes.recruitAll,
  orderCodes.openFort,
  orderCodes.openHero,
])
const fingerprint = (state) =>
  JSON.stringify([
    state.mode,
    state.selectedMap,
    state.selectedIndex,
    state.recruitAmount,
    state.buildings
      ?.filter((building) => building.built)
      .map((building) => building.id),
    state.resources,
    state.recruitUnit?.id,
    state.recruitMaximum,
    state.spellbook?.page,
    state.spellbook?.school,
    state.spellbook?.spells?.map((spell) => spell.id),
    state.armies?.map((army) =>
      army.slots?.map((unit) => unit && [unit.id, unit.count]),
    ),
  ])
function showBusy(button) {
  button.disabled = true
  button.setAttribute('aria-busy', 'true')
}
export function createActionFeedback(root) {
  let last = null
  let waiting = null
  let cancelLimit
  root.addEventListener(
    'click',
    (event) => {
      last = event.target.closest?.('button') || null
    },
    true,
  )
  function clear() {
    cancelLimit?.()
    if (waiting?.button.isConnected) {
      waiting.button.disabled = false
      waiting.button.removeAttribute('aria-busy')
    }
    waiting = null
  }
  return {
    begin(action, state) {
      if (!slowActions.has(action) || !last?.isConnected || last.disabled)
        return
      if (waiting?.button === last) return
      clear()
      waiting = { button: last, state: fingerprint(state), action }
      queueMicrotask(() => {
        if (waiting) showBusy(waiting.button)
      })
      const limit = startWait(
        action === orderCodes.startGame ? startLimit : actionLimit,
      )
      cancelLimit = limit.cancel
      void limit.finished.then(clear)
    },
    observe(state) {
      if (!waiting) return
      const { action } = waiting
      if (action === orderCodes.startGame && !startedModes.has(state.mode))
        return
      const openedTownHall =
        action === orderCodes.openBuilding && state.openTownHall
      if (openedTownHall || fingerprint(state) !== waiting.state) clear()
    },
    paint() {
      if (waiting?.button.isConnected) showBusy(waiting.button)
    },
    get starting() {
      return waiting?.action === orderCodes.startGame
    },
    clear,
  }
}
