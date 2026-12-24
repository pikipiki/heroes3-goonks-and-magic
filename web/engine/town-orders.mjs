import { flagOf, orderCodes } from './order-codes.mjs'
export const townOrders = Object.freeze({
  construct: (send, buildingId) =>
    send(orderCodes.constructBuilding, buildingId),
  openBuilding: (send, buildingId) => send(orderCodes.openBuilding, buildingId),
  openFort: (send) => send(orderCodes.openFort),
  hireCommander: (send) => send(orderCodes.hireCommander),
  openDwelling: (send, level) => send(orderCodes.openDwelling, level),
  improveBuilding: (send, buildingId) =>
    send(orderCodes.improveBuilding, buildingId),
  buyMachineFleet: (send) => send(orderCodes.buyMachineFleet),
  useCaveBuilder: (send, heroId, townId, { operation, selection, option }) => {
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
  setAmount: (send, amount) => send(orderCodes.setRecruitAmount, amount),
  confirm: (send) => send(orderCodes.confirmRecruitment),
  showWeekly: (send, shown) =>
    send(orderCodes.showWeeklyRecruits, flagOf(shown)),
  close: (send) => send(orderCodes.closeRecruitment),
  recruitAll: (send) => send(orderCodes.recruitAll),
  selectCreature: (send, level, unitId) =>
    send(orderCodes.selectFortCreature, level, unitId),
  recruitCreatures: (send, level, unitId, amount) =>
    send(orderCodes.recruitCreatures, level, unitId, amount),
})
export const creatureOrders = Object.freeze({
  inspect: (send, typeId) => send(orderCodes.inspectCreature, typeId),
  close: (send) => send(orderCodes.closeCreature),
  upgrade: (send, typeId) => send(orderCodes.upgradeTroop, typeId),
})
export const tavernOrders = Object.freeze({
  close: (send) => send(orderCodes.closeTavern),
  inspectHero: (send, index) => send(orderCodes.inspectTavernHero, index),
  recruitHero: (send, index, heroId) =>
    send(orderCodes.recruitHero, index, heroId),
})
export const marketOrders = Object.freeze({
  close: (send) => send(orderCodes.closeMarket),
  trade: (send, { give, receive, lots, price, amount }) =>
    send(orderCodes.tradeResources, give, receive, lots, price, amount),
  borrow: (send, resource, amount) =>
    send(orderCodes.borrowResources, resource, amount),
})
