import { contextualBattleAction } from './battle-action.mjs'
import { battleAim } from './battle-aim.mjs'
import { canInspectBattle, inspectionUnits } from './battle-inspection.mjs'
import { battleTeamCapabilities } from './battle-phase.mjs'
import { battleOrders } from './engine/battle-orders.mjs'
import { flagOf, orderCodes } from './engine/order-codes.mjs'
import { getLanguage } from './locale-state.mjs'
import { canCancelSpell } from './spell-targeting.mjs'
const reach = 16
const AWAY = { x: 0, y: 0 }
const cannotCast = {
  fr: 'Ton héros ne peut pas lancer de sort maintenant.',
  en: 'Your hero cannot cast a spell right now.',
}
const pointOf = (choice) => {
  const [across = NaN, down = NaN] = choice.split(',').map(Number)
  return { x: across, y: down }
}
const spellPresses = (options) => {
  const { getState, getCapabilities, send, notify, closeSheet } = options
  const cast = (order) => () => {
    if (!getCapabilities().magic) return
    closeSheet()
    order(send)
  }
  function confirmSpell() {
    const point = options.getSelected()
    if (point && canCancelSpell(getState())) {
      options.choosePoint(point)
    }
  }
  return {
    'battle-spell-confirm': confirmSpell,
    'battle-magic': () => {
      const state = getState()
      if (canCancelSpell(state)) options.cancelSpell()
      else if (!getCapabilities().magic) return
      else if (!state.heroHasSpellbook || state.heroCanCast === false)
        notify(cannotCast[getLanguage()])
      else battleOrders.castHeroSpell(send)
    },
    'cast-creature-ability': cast(battleOrders.castCreatureAbility),
    'cast-hero-spell': cast(battleOrders.castHeroSpell),
  }
}
const teamPresses = (options) => {
  const { getState, getCapabilities, cancelSpell, send } = options
  const stance = (action) => () => {
    if (canCancelSpell(getState())) cancelSpell(action)
    else options.takeStance(action)
  }
  return {
    'battle-auto': () => {
      const state = getState()
      if (canCancelSpell(state))
        cancelSpell(orderCodes.setAutoCombat, flagOf(true))
      else if (
        battleTeamCapabilities(state).auto &&
        !options.isAutoCombatPending()
      )
        options.requestAutoCombat(!state.autoCombat)
    },
    'battle-retreat': () => {
      const state = getState()
      if (canCancelSpell(state) && state.canRetreat === true) {
        cancelSpell(orderCodes.retreat)
        return
      }
      if (!getCapabilities().combatReady || state.canRetreat === false) return
      options.closeSheet()
      battleOrders.retreat(send)
    },
    wait: stance(orderCodes.waitInBattle),
    defend: stance(orderCodes.defendInBattle),
  }
}
const targetPresses = (options) => {
  const { getState, picker } = options
  const showEnemies = () => picker.show('enemies')
  return {
    'battle-inspect': () => {
      if (canInspectBattle(getState())) options.showInspection()
    },
    'battle-enemies': showEnemies,
    targets: showEnemies,
    'battle-allies': () => picker.show('allies'),
    'target-picker-back': picker.close,
    'target-picker-confirm': () => {
      const choice = picker.getChoice()
      picker.close()
      if (!choice) return
      if (getState().tacticsMode) options.chooseTacticsPoint(pointOf(choice))
      else options.choosePoint(pointOf(choice))
    },
  }
}
const isAllyAt = ({ battleUnits }, point) => {
  const unit = battleUnits?.find(
    (candidate) =>
      Math.hypot(candidate.x - point.x, candidate.y - point.y) < reach,
  )
  return !!unit && !unit.enemy
}
function inTactics(getCapabilities, press) {
  return () => {
    if (getCapabilities().endTactics) {
      press()
    }
  }
}
const movePresses = (options) => {
  const { getState, getCapabilities, getSelected, send } = options
  function cancelAim() {
    if (battleAim.source.read()) {
      options.choosePoint(AWAY)
    }
  }
  const canMove = () => !options.isCancellingSpell() && getCapabilities().move
  return {
    'battle-action': () => {
      const state = getState()
      if (canCancelSpell(state)) {
        options.cancelSpell()
        return
      }
      const point = getSelected()
      const action = contextualBattleAction(state, point)
      if (!canMove() || !point || !action.enabled) return
      const aimedHex = battleAim.prepareStrike()
      options.confirmSelection(point)
      battleOrders.actOnHex(send, aimedHex ?? action.hex)
    },
    'battle-aim-cancel': cancelAim,
    target: () => {
      const state = getState()
      const point = getSelected()
      if (!state.tacticsMode || !point || !canMove()) return
      if (!isAllyAt(state, point)) options.placeTacticsUnit(point)
    },
    'end-tactics': inTactics(getCapabilities, () => {
      options.clearSelection()
      battleOrders.endTactics(send)
    }),
    'next-tactics': inTactics(getCapabilities, () => {
      options.clearSelection()
      battleOrders.selectNextTacticsStack(send)
    }),
    'tactic-units': inTactics(getCapabilities, () =>
      options.picker.show('allies'),
    ),
  }
}
export const battlePresses = (options) => ({
  ...spellPresses(options),
  ...teamPresses(options),
  ...targetPresses(options),
  ...movePresses(options),
})
export const inspectStackPress = ({ getState, send }) => [
  'inspectStack',
  (value) => {
    const state = getState()
    const stackId = Number(value)
    if (
      canInspectBattle(state) &&
      inspectionUnits(state).some((unit) => unit.stackId === stackId)
    )
      battleOrders.inspectStack(send, stackId)
  },
]
