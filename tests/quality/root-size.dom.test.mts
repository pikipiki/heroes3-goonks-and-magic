import { expect, it } from 'vitest'
import { createRootSize } from '../../web/root-size.mjs'
import { signalWindow } from './browser-signal-fixtures.mts'
import { required } from '../../src/browser/required-value.mts'

import type { RootSizeTarget } from '../../src/browser/root-size.types.mts'
import type {
  ResizeFixturePropertyWriter,
  MeasuredFixtureRoot,
} from './root-size-viewport.types.mts'

declare const Object: ResizeFixturePropertyWriter

function countingRoot(): MeasuredFixtureRoot {
  const root = { reads: 0, width: 360, height: 715 }

  Object.defineProperty(root, 'clientWidth', {
    get(): number {
      root.reads += 1

      return root.width
    },
  })
  Object.defineProperty(root, 'clientHeight', {
    get(): number {
      root.reads += 1

      return root.height
    },
  })

  return root
}

it('reads the root size once until the observer reports a resize', (): void => {
  const root = countingRoot()
  let notify: (() => void) | null = null

  class FakeObserver {
    constructor(callback: () => void) {
      notify = callback
    }
    observe(target: RootSizeTarget): void {
      expect(target).toBe(root)
    }
  }

  const size = createRootSize(root, FakeObserver)

  expect([size.width, size.height, size.width]).toEqual([360, 715, 360])
  expect(root.reads).toBe(2)

  root.width = 715
  root.height = 360

  expect(size.width).toBe(360)

  required<() => void>(notify, 'root resize notification')()

  expect([size.width, size.height]).toEqual([715, 360])
  expect(root.reads).toBe(4)
})

it('reads the live size when no observer exists', (): void => {
  const root = countingRoot()
  const size = createRootSize(root, undefined)

  expect(size.width).toBe(360)

  root.width = 500

  expect(size.width).toBe(500)
})

it('forgets the size as soon as the window or visual viewport resizes', (): void => {
  const root = countingRoot()

  class QuietObserver {
    observe(): void {}
  }

  const viewport = new EventTarget()
  const events: EventTarget & { visualViewport?: EventTarget } =
    new EventTarget()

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

it('accepts an event source without listeners', (): void => {
  const root = countingRoot()

  class QuietObserver {
    observe(): void {}
  }

  expect(createRootSize(root, QuietObserver, {}).height).toBe(715)
})
