import { orderCodes } from './engine/order-codes.mjs'

import type {
  MobileStateUpdateOptions,
  MobileTransitionState,
  UpdateMobileState,
} from './mobile-state-update.types.mjs'

function keepsBattleSession(state: MobileTransitionState): boolean {
  if (state.mode === 'battle' || state.mode === 'dialog') {
    return true
  }

  if (state.mode === 'spellbook') {
    return Boolean(state.spellbook?.inCombat)
  }

  return state.mode === 'creature' && Boolean(state.creatureUnit?.inCombat)
}

function selectsDefaultHero(state: MobileTransitionState): boolean {
  const mapTurn = state.mode === 'map' && state.turn
  const hasUnselectedHeroes = !state.heroName && state.heroes?.length

  return Boolean(mapTurn && hasUnselectedHeroes)
}

export function createMobileStateUpdate(
  options: MobileStateUpdateOptions,
): UpdateMobileState {
  function update(next: MobileTransitionState, refresh = false): void {
    if (options.hold(next, refresh)) {
      return
    }

    if (!keepsBattleSession(next)) {
      options.endBattleSession()
    }

    options.settleRecruitment(next)
    const previous = options.current()
    const changedTurn = next.turn !== previous.turn
    const changedActor = next.activeStack !== previous.activeStack
    const changedPhase =
      Boolean(next.tacticsMode) !== Boolean(previous.tacticsMode)
    const changedMode = next.mode !== previous.mode
    const changedSpell =
      Boolean(next.spellTargeting) !== Boolean(previous.spellTargeting)
    options.accept(next)
    if (options.heroMove.settle(options.current())?.outcome === 'observed') {
      options.clearSelection()
      options.command(orderCodes.moveHero)
    }

    if (changedSpell) {
      options.clearSelection()
      options.clearBattleMove()
    }

    options.refreshBattleOrders()
    options.publish(options.current())
    if (selectsDefaultHero(options.current())) {
      options.command(orderCodes.selectHero, 0)
    }

    options.updateShell()
    const entersCreature = changedMode && options.current().mode === 'creature'
    if (entersCreature && options.currentSheet() === 'army') {
      options.restoreArmyAfterDetail()
    }

    if (changedMode) {
      options.enterScreen()
    }

    const actorChanged = changedMode || changedActor || changedPhase
    if (options.current().mode === 'battle' && actorChanged) {
      options.followActor()
    }

    options.syncScene()
    options.updateViews()
    options.finish(changedTurn, refresh)
  }

  return update
}
