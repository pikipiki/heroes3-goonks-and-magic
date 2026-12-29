import { sendPointer } from './engine/engine-gate.mjs'
const OPEN_POPUP = 2
const CLOSE_POPUP = 3
const HELD_POPUP_DURATION = 1700
export function createMobilePointer({
  clock = Date.now,
  send: sendNative = sendPointer,
} = {}) {
  let openPopup = null
  let heldPopup = null
  function send(point, action = 0) {
    if (action === OPEN_POPUP) {
      if (openPopup) {
        sendNative(openPopup, CLOSE_POPUP)
      }
      openPopup = point
    }
    if (action === CLOSE_POPUP) {
      openPopup = null
    }
    sendNative(point, action)
  }
  function hold(point) {
    send(point, OPEN_POPUP)
    heldPopup = { point, end: clock() + HELD_POPUP_DURATION }
  }
  function expire() {
    if (heldPopup && clock() >= heldPopup.end) {
      const { point } = heldPopup
      heldPopup = null
      if (point === openPopup) {
        send(point, CLOSE_POPUP)
      }
    }
  }
  return { send, hold, expire }
}
