import { heroOrders } from './engine/hero-orders.mjs'
const settleLimit = 6
export function artifactReturnSlot(heroWindow, sourceSlot) {
  const source = [...heroWindow.slots, ...heroWindow.backpack].find(
    (slot) => slot.slot === sourceSlot,
  )
  if (source?.allowed && !source.name) return sourceSlot
  return heroWindow.backpack.find((slot) => slot.allowed && !slot.name)?.slot
}
function placedAt(heroWindow, slotNumber) {
  return [...heroWindow.slots, ...heroWindow.backpack].find(
    (slot) => slot.slot === slotNumber,
  )?.name
}
export function createArtifactSwapReturn(command) {
  let pending = null
  const waitAgain = (swap) => {
    swap.updates += 1
    if (swap.updates < settleLimit) return true
    pending = null
    return false
  }
  return {
    begin(sourceSlot, destination, movingName) {
      pending =
        sourceSlot !== null && destination.name
          ? {
              sourceSlot,
              targetSlot: destination.slot,
              movingName,
              returning: false,
              updates: 0,
            }
          : null
    },
    settle(heroWindow) {
      if (!pending) return false
      if (!heroWindow?.picked) {
        pending = null
        return false
      }
      if (pending.returning) return waitAgain(pending)
      if (placedAt(heroWindow, pending.targetSlot) !== pending.movingName)
        return waitAgain(pending)
      const slot = artifactReturnSlot(heroWindow, pending.sourceSlot)
      if (slot === undefined) {
        pending = null
        return false
      }
      pending = { ...pending, returning: true, updates: 0 }
      heroOrders.pressArtifact(command, slot)
      return true
    },
  }
}
