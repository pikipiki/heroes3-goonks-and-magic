import { flagOf, orderCodes } from './order-codes.mjs'
import type { SendOrder } from './order-codes.mjs'

export interface HenchmanOrder {
  readonly action: number
  readonly slot: number
  readonly creature: number
  readonly revision: number
}

export interface TroopEquipmentOrder {
  readonly slot: number
  readonly backpackSlot: number
  readonly itemId: number
  readonly equipped: number
}

export const heroOrders = Object.freeze({
  open: (send: SendOrder) => send(orderCodes.openHero),
  close: (send: SendOrder) => send(orderCodes.closeHero),
  openCommander: (send: SendOrder) => send(orderCodes.openCommander),
  pressArtifact: (send: SendOrder, slot: number) =>
    send(orderCodes.pressArtifact, slot),
  returnHeldArtifact: (send: SendOrder) => send(orderCodes.returnHeldArtifact),
  combineArtifact: (
    send: SendOrder,
    heroId: number,
    slot: number,
    combination: number,
  ) => send(orderCodes.combineArtifact, heroId, slot, combination),
  refreshArtifacts: (send: SendOrder, heroId: number) =>
    send(orderCodes.refreshArtifacts, heroId),
  spy: (send: SendOrder, heroId: number) => send(orderCodes.spyOnHero, heroId),
  setWarMachine: (
    send: SendOrder,
    heroId: number,
    machine: number,
    active: number,
  ) => send(orderCodes.setWarMachine, heroId, machine, active),
  commandHenchman: (
    send: SendOrder,
    heroId: number,
    { action, slot, creature, revision }: HenchmanOrder,
  ) => {
    send(orderCodes.commandHenchman, heroId, action, slot, creature, revision)
  },
  equipTroop: (
    send: SendOrder,
    heroId: number,
    { slot, backpackSlot, itemId, equipped }: TroopEquipmentOrder,
  ) => {
    send(orderCodes.equipTroop, heroId, slot, backpackSlot, itemId, equipped)
  },
  improveArtifact: (
    send: SendOrder,
    site: number,
    choice: number,
    revision: number,
  ) => send(orderCodes.improveArtifact, site, choice, revision),
  showMithrilPanel: (send: SendOrder, shown: boolean) =>
    send(orderCodes.showMithrilPanel, flagOf(shown)),
})

export const progressionOrders = Object.freeze({
  selectCommanderSkill: (send: SendOrder, choice: number) =>
    send(orderCodes.selectCommanderSkill, choice),
  select: (send: SendOrder, choice: number, queryId: number) =>
    send(orderCodes.selectProgression, choice, queryId),
  confirm: (send: SendOrder, choice: number, queryId: number) =>
    send(orderCodes.confirmProgression, choice, queryId),
  cancel: (send: SendOrder, queryId: number) =>
    send(orderCodes.cancelProgression, 0, queryId),
})
