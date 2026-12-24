import { flagOf, orderCodes } from './order-codes.mjs'
const stopAiming = 2
export const battleOrders = Object.freeze({
  stopAiming: (send) => send(orderCodes.aimSpell, stopAiming),
  setAutoCombat: (send, enabled) =>
    send(orderCodes.setAutoCombat, flagOf(enabled)),
})
export const spellbookOrders = Object.freeze({
  selectSpell: (send, spellId) => send(orderCodes.selectSpell, spellId),
  turnPage: (send, direction) => send(orderCodes.turnSpellPage, direction),
  chooseSchool: (send, school) => send(orderCodes.chooseSpellSchool, school),
  chooseContext: (send, context) =>
    send(orderCodes.chooseSpellContext, context),
})
