import { sendOrder } from './engine-gate.mjs'
import { orderCodes } from './order-codes.mjs'
export function canWidenBattle() {
  return globalThis.window?.Module?._vcmiWideBattle !== undefined
}
export function sendWideBattle(isWanted) {
  const wanted = Number(isWanted)
  window.Module?._vcmiWideBattle?.(wanted)
  sendOrder(orderCodes.setVerticalBattle, wanted, 0)
}
