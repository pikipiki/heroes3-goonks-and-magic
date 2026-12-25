import { expect, it } from 'vitest'
import { createRootSize } from '../../web/root-size.mjs'
import { signalWindow } from './browser-signal-fixtures.mjs'

function countingRoot() {
  const root = { reads: 0, width: 360, height: 715 }

  Object.defineProperty(root, 'clientWidth', {
    get() {
      root.reads += 1

      return root.width
    },
  })
  Object.defineProperty(root, 'clientHeight', {
    get() {
      root.reads += 1

      return root.height
    },
  })

  return root
}

it('reads the root size once until the observer reports a resize', () => {
  const root = countingRoot()
  let notify = null

  class FakeObserver {
    constructor(callback) {
      notify = callback
    }
    observe(target) {
      expect(target).toBe(root)
    }
  }

  const size = createRootSize(root, FakeObserver)

  expect([size.width, size.height, size.width]).toEqual([360, 715, 360])
  expect(root.reads).toBe(2)

  root.width = 715
  root.height = 360

  expect(size.width).toBe(360)

  notify()

  expect([size.width, size.height]).toEqual([715, 360])
  expect(root.reads).toBe(4)
})

it('reads the live size when no observer exists', () => {
  const root = countingRoot()
  const size = createRootSize(root, undefined)

  expect(size.width).toBe(360)

  root.width = 500

  expect(size.width).toBe(500)
})

it('forgets the size as soon as the window or visual viewport resizes', () => {
  const root = countingRoot()

  class QuietObserver {
    observe() {}
  }

  const viewport = new EventTarget()
  const events = new EventTarget()

  events.visualViewport = viewport

  const size = createRootSize(root, QuietObserver, events)

  expect(size.width).toBe(360)

  root.width = 715
  signalWindow('resize', events)

  expect(size.width).toBe(715)

  root.width = 500
  signalWindow('orientationchange', events)

  expect(size.width).toBe(500)

  root.width = 420
  signalWindow('resize', viewport)

  expect(size.width).toBe(420)
})

it('accepts an event source without listeners', () => {
  const root = countingRoot()

  class QuietObserver {
    observe() {}
  }

  expect(createRootSize(root, QuietObserver, {}).height).toBe(715)
})
