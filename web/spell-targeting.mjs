import { battleOrders } from './engine/battle-orders.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { createOrderWait } from './engine/order-wait.mjs'
import { battleCapabilities } from './battle-phase.mjs'
const cancellationLifetime = 5000
export const canCancelSpell = (state) =>
  state.mode === 'battle' &&
  state.spellTargeting === true &&
  !state.autoCombat &&
  !state.tacticsMode &&
  (state.round ?? 0) > 0
export function spellTargetCell(state, point) {
  if (!point) return null
  let nearest = null
  let distance = Infinity
  for (const cell of state.battleCells || []) {
    const delta = (cell.x - point.x) ** 2 + (cell.y - point.y) ** 2
    if (delta < distance) {
      nearest = cell
      distance = delta
    }
  }
  return nearest?.spellTarget === false ? null : nearest
}
function actionReady(state, pending) {
  if (pending.action === orderCodes.setAutoCombat)
    return state.canAutoCombat === true
  if (!battleCapabilities(state).combatReady) return false
  if (pending.action === orderCodes.retreat) return state.canRetreat === true
  return pending.actor === undefined || state.activeStack === pending.actor
}
const isCancelled = (state, order) =>
  !state.spellTargeting && (order.action === null || actionReady(state, order))
export function createSpellTargetingRecovery({
  command,
  onChange = () => {},
  onError = () => {},
  clock = () => Date.now(),
}) {
  const wait = createOrderWait({
    clock,
    lifetime: cancellationLifetime,
    isAbandoned: (state, { round }) =>
      state.mode !== 'battle' || !!state.tacticsMode || state.round !== round,
    isObserved: isCancelled,
  })
  return {
    request(state, action = null, value = 0) {
      if (wait.pending || !canCancelSpell(state)) return false
      wait.begin({
        action,
        value,
        actor: state.activeStack,
        round: state.round,
      })
      battleOrders.stopAiming(command)
      onChange()
      return true
    },
    update(state) {
      const settled = wait.settle(state)
      if (!settled) return
      const { outcome, order } = settled
      onChange()
      if (outcome === 'expired')
        onError('Spell cancellation was not confirmed. Try Cancel spell again.')
      if (outcome === 'observed' && order.action !== null)
        command(order.action, order.value)
    },
    get pending() {
      return wait.pending
    },
  }
}
