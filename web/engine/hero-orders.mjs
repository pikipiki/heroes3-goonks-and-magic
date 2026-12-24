import { flagOf, orderCodes } from './order-codes.mjs'
export const heroOrders = Object.freeze({
  open: (send) => send(orderCodes.openHero),
  close: (send) => send(orderCodes.closeHero),
  openCommander: (send) => send(orderCodes.openCommander),
  pressArtifact: (send, slot) => send(orderCodes.pressArtifact, slot),
  returnHeldArtifact: (send) => send(orderCodes.returnHeldArtifact),
  combineArtifact: (send, heroId, slot, combination) =>
    send(orderCodes.combineArtifact, heroId, slot, combination),
  refreshArtifacts: (send, heroId) => send(orderCodes.refreshArtifacts, heroId),
  spy: (send, heroId) => send(orderCodes.spyOnHero, heroId),
  setWarMachine: (send, heroId, machine, active) =>
    send(orderCodes.setWarMachine, heroId, machine, active),
  commandHenchman: (send, heroId, { action, slot, creature, revision }) => {
    send(orderCodes.commandHenchman, heroId, action, slot, creature, revision)
  },
  equipTroop: (send, heroId, { slot, backpackSlot, itemId, equipped }) => {
    send(orderCodes.equipTroop, heroId, slot, backpackSlot, itemId, equipped)
  },
  improveArtifact: (send, site, choice, revision) =>
    send(orderCodes.improveArtifact, site, choice, revision),
  showMithrilPanel: (send, shown) =>
    send(orderCodes.showMithrilPanel, flagOf(shown)),
})
export const progressionOrders = Object.freeze({
  selectCommanderSkill: (send, choice) =>
    send(orderCodes.selectCommanderSkill, choice),
  select: (send, choice, queryId) =>
    send(orderCodes.selectProgression, choice, queryId),
  confirm: (send, choice, queryId) =>
    send(orderCodes.confirmProgression, choice, queryId),
  cancel: (send, queryId) => send(orderCodes.cancelProgression, 0, queryId),
})
