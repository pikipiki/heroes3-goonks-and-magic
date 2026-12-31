import type { ReliefPainter } from '../contracts/graphics.types.mjs'
import type {
  PresenceOptions,
  ReliefPresence,
} from './relief-presence.types.mjs'

export function createReliefPresence({
  show,
  hide,
}: PresenceOptions): ReliefPresence {
  let ready: ReliefPainter | undefined
  let isAwake = false

  function appear(): void {
    if (ready && isAwake) {
      show(ready)
    }
  }

  function accept(painter: ReliefPainter): void {
    ready = painter
    appear()
  }

  function forget(): void {
    ready = undefined
  }

  function isReady(): boolean {
    return ready !== undefined
  }

  function isResting(): boolean {
    return !isAwake
  }

  function wake(): void {
    if (!isAwake) {
      isAwake = true
      appear()
    }
  }

  function rest(): void {
    isAwake = false
    hide()
  }

  return { accept, forget, isReady, isResting, wake, rest }
}
