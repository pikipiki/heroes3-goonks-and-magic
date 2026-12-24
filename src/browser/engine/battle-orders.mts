import { flagOf, orderCodes } from './order-codes.mjs'
import type { SendOrder } from './order-codes.mjs'

const heroSpell = 0
const creatureAbility = 1
const stopAiming = 2
const actOnHex = 4

export const battleOrders = Object.freeze({
  castHeroSpell: (send: SendOrder) => send(orderCodes.aimSpell, heroSpell),
  castCreatureAbility: (send: SendOrder) =>
    send(orderCodes.aimSpell, creatureAbility),
  stopAiming: (send: SendOrder) => send(orderCodes.aimSpell, stopAiming),
  actOnHex: (send: SendOrder, hex: number | undefined) =>
    send(orderCodes.aimSpell, actOnHex, ...(hex === undefined ? [] : [hex])),
  retreat: (send: SendOrder) => send(orderCodes.retreat),
  endTactics: (send: SendOrder) => send(orderCodes.endTactics),
  selectNextTacticsStack: (send: SendOrder) =>
    send(orderCodes.selectNextTacticsStack),
  inspectStack: (send: SendOrder, stackId: number) =>
    send(orderCodes.inspectBattleStack, stackId),
  setAutoCombat: (send: SendOrder, enabled: boolean) =>
    send(orderCodes.setAutoCombat, flagOf(enabled)),
})

export const spellbookOrders = Object.freeze({
  selectSpell: (send: SendOrder, spellId: number) =>
    send(orderCodes.selectSpell, spellId),
  turnPage: (send: SendOrder, direction: number) =>
    send(orderCodes.turnSpellPage, direction),
  chooseSchool: (send: SendOrder, school: number) =>
    send(orderCodes.chooseSpellSchool, school),
  chooseContext: (send: SendOrder, context: number) =>
    send(orderCodes.chooseSpellContext, context),
})
