import { createBattleAutocombat } from './battle-autocombat.mjs'
import { battleCapabilities } from './battle-phase.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { createSpellTargetingRecovery } from './spell-targeting.mjs'
export function createMobileCombatOrders(options) {
  const autocombat = createBattleAutocombat({
    command: options.command,
    onChange: options.refresh,
    onError: options.notify,
  })
  const spellRecovery = createSpellTargetingRecovery({
    command: sendAfterAiming,
    onChange: options.refresh,
    onError: options.notify,
  })
  function pendingAuto() {
    return autocombat.pending?.enabled ?? null
  }
  function effectiveBattle() {
    const state = options.current()
    return pendingAuto() === true ? { ...state, autoCombat: true } : state
  }
  function takeStance(action) {
    const ready = battleCapabilities(effectiveBattle()).combatReady
    const state = options.current()
    const active = Number.isInteger(state.activeStack)
    const waitUnavailable =
      action === orderCodes.waitInBattle && state.canWait === false
    const mayAct = ready && active
    if (!mayAct || waitUnavailable) {
      return
    }
    options.clearSelection()
    options.command(action, Number(state.activeStack), Number(state.round))
  }
  function requestAutocombat(enabled) {
    return autocombat.request(options.current(), enabled)
  }
  function sendAfterAiming(action, value = 0) {
    if (action === orderCodes.setAutoCombat) {
      requestAutocombat(Boolean(value))
    } else if (
      action === orderCodes.waitInBattle ||
      action === orderCodes.defendInBattle
    ) {
      takeStance(action)
    } else {
      options.command(action, value)
    }
  }
  function pendingSpell() {
    return spellRecovery.pending
  }
  function cancelSpell(action = null, value = 0) {
    options.clearSelection()
    options.clearBattleMove()
    if (options.sheetOpen()) {
      options.closeSheet()
    }
    return spellRecovery.request(options.current(), action, value)
  }
  function update() {
    spellRecovery.update(options.current())
    autocombat.update(options.current())
  }
  return {
    effectiveBattle,
    pendingAuto,
    requestAutocombat,
    pendingSpell,
    cancelSpell,
    takeStance,
    update,
  }
}
