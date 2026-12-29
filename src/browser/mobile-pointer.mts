import { sendPointer } from './engine/engine-gate.mjs'

import type { LayoutPoint } from './mobile-layout.mjs'
import type {
  HeldPointerPopup,
  MobilePointer,
  MobilePointerOptions,
} from './mobile-pointer.types.mjs'

const OPEN_POPUP = 2
const CLOSE_POPUP = 3
const HELD_POPUP_DURATION = 1700

export function createMobilePointer({
  clock = Date.now,
  send: sendNative = sendPointer,
}: MobilePointerOptions = {}): MobilePointer {
  let openPopup: LayoutPoint | null = null
  let heldPopup: HeldPointerPopup | null = null

  function send(point: LayoutPoint, action = 0): void {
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

  function hold(point: LayoutPoint): void {
    send(point, OPEN_POPUP)
    heldPopup = { point, end: clock() + HELD_POPUP_DURATION }
  }

  function expire(): void {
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
