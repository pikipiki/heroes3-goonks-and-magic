import { signalPointer } from './dom-signal-fixtures.mjs'

export function playerHand(surface) {
  const contacts = new Map()
  const pressed = new Set()
  let latest = 1
  return (name) => {
    const signal = (type, left, top, target = surface) => {
      const { pointerId, isPrimary } = contacts.get(name)
      return signalPointer(target, type, {
        pointerId,
        isPrimary,
        pointerType: 'touch',
        button: 0,
        clientX: left,
        clientY: top,
      })
    }
    return {
      contact: () => contacts.get(name).pointerId,
      press(left, top, target) {
        latest += 1
        contacts.set(name, { pointerId: latest, isPrimary: pressed.size === 0 })
        pressed.add(name)
        return signal('pointerdown', left, top, target)
      },
      move: (left, top) => signal('pointermove', left, top),
      release(left, top) {
        pressed.delete(name)
        signal('pointerup', left, top)
      },
      cancel(left, top) {
        pressed.delete(name)
        signal('pointercancel', left, top)
      },
    }
  }
}
