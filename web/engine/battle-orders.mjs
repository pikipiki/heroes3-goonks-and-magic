import { flagOf, orderCodes } from './order-codes.mjs'
const heroSpell = 0
const creatureAbility = 1
const stopAiming = 2
const actOnHex = 4
export const battleOrders = Object.freeze({
  castHeroSpell: (send) => send(orderCodes.aimSpell, heroSpell),
  castCreatureAbility: (send) => send(orderCodes.aimSpell, creatureAbility),
  stopAiming: (send) => send(orderCodes.aimSpell, stopAiming),
  actOnHex: (send, hex) =>
    send(orderCodes.aimSpell, actOnHex, ...(hex === undefined ? [] : [hex])),
  retreat: (send) => send(orderCodes.retreat),
  endTactics: (send) => send(orderCodes.endTactics),
  selectNextTacticsStack: (send) => send(orderCodes.selectNextTacticsStack),
  inspectStack: (send, stackId) => send(orderCodes.inspectBattleStack, stackId),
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
