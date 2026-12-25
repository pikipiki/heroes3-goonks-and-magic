import { flagOf, orderCodes } from './order-codes.mjs'
import type { DeployTroopOrder } from './army-orders.types.mjs'
import type { SendOrder } from './order-codes.mjs'

export interface TroopPlace {
  readonly armyId: number
  readonly slot: number
}

export interface ExchangeMove {
  readonly side: number
  readonly slot: number
  readonly targetSlot: number
}

function deployTroop(
  send: SendOrder,
  { heroId, slot, count, direction, takeBack }: DeployTroopOrder,
): void {
  send(orderCodes.deployTroop, heroId, slot, count, direction, flagOf(takeBack))
}

export const armyOrders = Object.freeze({
  inspectTroop: (send: SendOrder, armyId: number, slot: number) =>
    send(orderCodes.inspectTroop, armyId, slot),
  moveTroop: (send: SendOrder, from: TroopPlace, target: TroopPlace) => {
    const { armyId, slot } = from
    send(orderCodes.moveTroop, armyId, slot, target.armyId, target.slot, 0)
  },
  swapArmies: (send: SendOrder, from: number, target: number) =>
    send(orderCodes.swapArmies, from, target),
  splitTroop: (
    send: SendOrder,
    from: TroopPlace,
    target: TroopPlace,
    amount: number,
  ) => {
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
  dismissTroop: (
    send: SendOrder,
    { armyId, slot }: TroopPlace,
    unitId: number,
    count: number,
  ) => send(orderCodes.dismissTroop, armyId, slot, unitId, count),
  deployTroop,
  quoteUpgrade: (send: SendOrder, armyId: number) =>
    send(orderCodes.quoteArmyUpgrade, armyId),
  upgradeArmy: (send: SendOrder, armyId: number, quote: number) =>
    send(orderCodes.upgradeArmy, armyId, quote),
})

export const exchangeOrders = Object.freeze({
  finish: (send: SendOrder) => send(orderCodes.finishExchange),
  moveArtifact: (
    send: SendOrder,
    { side, slot, targetSlot }: ExchangeMove,
    itemId: number,
    targetId: number,
  ) => {
    send(
      orderCodes.moveExchangedArtifact,
      side,
      slot,
      targetSlot,
      itemId,
      targetId,
    )
  },
  moveTroop: (
    send: SendOrder,
    { side, slot, targetSlot }: ExchangeMove,
    quantity: number,
    itemId: number,
  ) => {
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
