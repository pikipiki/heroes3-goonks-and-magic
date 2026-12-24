import { contextualBattleAction } from './battle-action.mjs'
import { canInspectBattle } from './battle-inspection.mjs'
import { translate } from './i18n.mjs'
import { canCancelSpell } from './spell-targeting.mjs'
export function tacticActions({ capabilities, selectedPoint, wording }) {
  const finished = !capabilities.endTactics
  return [
    {
      action: 'target',
      label: wording('✓ Placer', '✓ Place'),
      primary: true,
      disabled: !selectedPoint || !capabilities.move,
    },
    {
      action: 'end-tactics',
      label: wording('⚔ Combattre', '⚔ Fight'),
      disabled: finished,
    },
    {
      action: 'tactic-units',
      label: wording('Troupes', 'Army'),
      disabled: finished,
    },
    {
      action: 'next-tactics',
      label: wording('Suivante', 'Next'),
      disabled: finished,
    },
  ]
}
function mainAction(view) {
  const { state, capabilities, selectedPoint, spellPending, wording } = view
  const main = { action: 'battle-action', primary: true }
  if (canCancelSpell(state))
    return {
      ...main,
      label: wording('Annuler le sort', 'Cancel spell'),
      disabled: spellPending,
    }
  const order = contextualBattleAction(state, selectedPoint)
  return {
    ...main,
    label: translate(order.label),
    disabled: !capabilities.move || spellPending || !order.enabled,
  }
}
function cannotCast({ state, capabilities, spellPending }) {
  if (spellPending) return true
  if (state.spellTargeting === true) return false
  return (
    !capabilities.magic ||
    !state.heroHasSpellbook ||
    state.heroCanCast === false
  )
}
export function battleActions(view) {
  const { state, capabilities, spellPending, wording } = view
  const waited = state.canWait === false
  const cannotHold =
    !(capabilities.combatReady || capabilities.targeting) || spellPending
  const buttons = [
    mainAction(view),
    {
      action: 'battle-magic',
      label: wording('Magie', 'Magic'),
      disabled: cannotCast(view),
    },
    {
      action: 'targets',
      label: wording('Cibles', 'Targets'),
      disabled: !capabilities.move || spellPending,
    },
    {
      action: 'wait',
      label: waited
        ? wording('Déjà attendu', 'Already waited')
        : wording('Attendre', 'Wait'),
      disabled: waited || cannotHold,
    },
    {
      action: 'defend',
      label: wording('⛨ Défendre', '⛨ Defend'),
      disabled: cannotHold,
    },
    {
      action: 'battle-inspect',
      label: wording('Inspecter', 'Inspect'),
      disabled: !canInspectBattle(state),
    },
  ]
  return buttons.map((button) => ({ ...button, keepLanguage: true }))
}
