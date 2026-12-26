import { flagOf, orderCodes } from './order-codes.mjs'
function deployTroop(send, { heroId, slot, count, direction, takeBack }) {
  send(orderCodes.deployTroop, heroId, slot, count, direction, flagOf(takeBack))
}
export const armyOrders = Object.freeze({
  inspectTroop: (send, armyId, slot) =>
    send(orderCodes.inspectTroop, armyId, slot),
  moveTroop: (send, from, target) => {
    const { armyId, slot } = from
    send(orderCodes.moveTroop, armyId, slot, target.armyId, target.slot, 0)
  },
  swapArmies: (send, from, target) => send(orderCodes.swapArmies, from, target),
  splitTroop: (send, from, target, amount) => {
    const { armyId, slot } = from
    send(
      orderCodes.splitTroop,
      armyId,
      slot,
      target.armyId,
      target.slot,
      amount,
    )
  },
  dismissTroop: (send, { armyId, slot }, unitId, count) =>
    send(orderCodes.dismissTroop, armyId, slot, unitId, count),
  deployTroop,
  quoteUpgrade: (send, armyId) => send(orderCodes.quoteArmyUpgrade, armyId),
  upgradeArmy: (send, armyId, quote) =>
    send(orderCodes.upgradeArmy, armyId, quote),
})
export const exchangeOrders = Object.freeze({
  finish: (send) => send(orderCodes.finishExchange),
  moveArtifact: (send, { side, slot, targetSlot }, itemId, targetId) => {
    send(
      orderCodes.moveExchangedArtifact,
      side,
      slot,
      targetSlot,
      itemId,
      targetId,
    )
  },
  moveTroop: (send, { side, slot, targetSlot }, quantity, itemId) => {
    send(
      orderCodes.moveExchangedTroop,
      side,
      slot,
      targetSlot,
      quantity,
      itemId,
    )
  },
})
