import { flagOf, orderCodes } from './order-codes.mjs'
import type { SendOrder } from './order-codes.mjs'

type SendBuildingOrder = (code: number, buildingId: number | null) => void

export interface CaveWork {
  readonly operation: number
  readonly selection: number
  readonly option: number
}

export interface TradeOffer {
  readonly give: number
  readonly receive: number
  readonly lots: number
  readonly price: number
  readonly amount: number
}

export const townOrders = Object.freeze({
  construct: (send: SendOrder, buildingId: number) =>
    send(orderCodes.constructBuilding, buildingId),
  openBuilding: (send: SendOrder, buildingId: number) =>
    send(orderCodes.openBuilding, buildingId),
  openFort: (send: SendOrder) => send(orderCodes.openFort),
  hireCommander: (send: SendOrder) => send(orderCodes.hireCommander),
  openDwelling: (send: SendOrder, level: number) =>
    send(orderCodes.openDwelling, level),
  improveBuilding: (send: SendBuildingOrder, buildingId: number | null) =>
    send(orderCodes.improveBuilding, buildingId),
  buyMachineFleet: (send: SendOrder) => send(orderCodes.buyMachineFleet),
  useCaveBuilder: (
    send: SendOrder,
    heroId: number,
    townId: number,
    { operation, selection, option }: CaveWork,
  ) => {
    send(
      orderCodes.useCaveBuilder,
      heroId,
      townId,
      operation,
      selection,
      option,
    )
  },
})

export const recruitmentOrders = Object.freeze({
  setAmount: (send: SendOrder, amount: number) =>
    send(orderCodes.setRecruitAmount, amount),
  confirm: (send: SendOrder) => send(orderCodes.confirmRecruitment),
  showWeekly: (send: SendOrder, shown: boolean) =>
    send(orderCodes.showWeeklyRecruits, flagOf(shown)),
  close: (send: SendOrder) => send(orderCodes.closeRecruitment),
  recruitAll: (send: SendOrder) => send(orderCodes.recruitAll),
  selectCreature: (send: SendOrder, level: number, unitId: number) =>
    send(orderCodes.selectFortCreature, level, unitId),
  recruitCreatures: (
    send: SendOrder,
    level: number,
    unitId: number,
    amount: number,
  ) => send(orderCodes.recruitCreatures, level, unitId, amount),
})

export const creatureOrders = Object.freeze({
  inspect: (send: SendOrder, typeId: number) =>
    send(orderCodes.inspectCreature, typeId),
  close: (send: SendOrder) => send(orderCodes.closeCreature),
  upgrade: (send: SendOrder, typeId: number) =>
    send(orderCodes.upgradeTroop, typeId),
})

export const tavernOrders = Object.freeze({
  close: (send: SendOrder) => send(orderCodes.closeTavern),
  inspectHero: (send: SendOrder, index: number) =>
    send(orderCodes.inspectTavernHero, index),
  recruitHero: (send: SendOrder, index: number, heroId: number) =>
    send(orderCodes.recruitHero, index, heroId),
})

export const marketOrders = Object.freeze({
  close: (send: SendOrder) => send(orderCodes.closeMarket),
  trade: (
    send: SendOrder,
    { give, receive, lots, price, amount }: TradeOffer,
  ) => send(orderCodes.tradeResources, give, receive, lots, price, amount),
  borrow: (send: SendOrder, resource: number, amount: number) =>
    send(orderCodes.borrowResources, resource, amount),
})
