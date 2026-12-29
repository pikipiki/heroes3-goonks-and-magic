import { createBattleAutocombat } from './battle-autocombat.mjs'
import { battleCapabilities } from './battle-phase.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { createSpellTargetingRecovery } from './spell-targeting.mjs'

import type {
  MobileCombatOrders,
  MobileCombatOrdersOptions,
  MobileCombatState,
} from './mobile-combat-orders.types.mjs'
import type { PendingSpellCancellation } from './spell-targeting.mjs'

export function createMobileCombatOrders(
  options: MobileCombatOrdersOptions,
): MobileCombatOrders {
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

  function pendingAuto(): boolean | null {
    return autocombat.pending?.enabled ?? null
  }

  function effectiveBattle(): MobileCombatState {
    const state = options.current()

    return pendingAuto() === true ? { ...state, autoCombat: true } : state
  }

  function takeStance(action: number): void {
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

  function requestAutocombat(enabled: boolean): boolean {
    return autocombat.request(options.current(), enabled)
  }

  function sendAfterAiming(action: number, value = 0): void {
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

  function pendingSpell(): PendingSpellCancellation | null {
    return spellRecovery.pending
  }

  function cancelSpell(action: number | null = null, value = 0): boolean {
    options.clearSelection()
    options.clearBattleMove()
    if (options.sheetOpen()) {
      options.closeSheet()
    }

    return spellRecovery.request(options.current(), action, value)
  }

  function update(): void {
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
