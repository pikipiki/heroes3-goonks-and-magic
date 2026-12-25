import { createOrderWait } from './engine/order-wait.mjs'
const CASTING_MODES = new Set(['battle', 'spellbook'])
function isSpent({ hero, mana }, spell) {
  return hero === spell.hero && mana !== undefined && mana < spell.mana
}
function isCanceled(observation, spell) {
  const { hero, mode, reopened } = observation
  return (
    !isSpent(observation, spell) &&
    (hero !== spell.hero || reopened || !CASTING_MODES.has(mode))
  )
}
export function createSpellMemory() {
  const used = new Map()
  const cast = createOrderWait({
    isObserved: isSpent,
    isAbandoned: isCanceled,
  })
  function previousOf(hero) {
    return used.get(hero) ?? null
  }
  function isWaiting() {
    return cast.pending !== null
  }
  function settle(observation) {
    const settled = cast.settle(observation)
    if (settled?.outcome === 'observed') {
      used.set(settled.order.hero, settled.order)
    }
  }
  return {
    previousOf,
    isWaiting,
    begin: cast.begin,
    forget: cast.forget,
    settle,
  }
}
