import { flagOf, orderCodes } from './order-codes.mjs'
import type { SendOrder } from './order-codes.mjs'

const stopAiming = 2

export const battleOrders = Object.freeze({
  stopAiming: (send: SendOrder) => send(orderCodes.aimSpell, stopAiming),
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
