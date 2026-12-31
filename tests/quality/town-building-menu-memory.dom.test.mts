import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { freeMemory } from './memory-fixture.mts'
import {
  ControllableImage,
  MockResizeObserver,
  restoreImageDecode,
} from './town-building-menu-fixtures.mts'
import { openTownMenu } from './town-menu-player-fixtures.mts'

import type { MockInstance } from 'vitest'

import type { LoadSignal } from './town-building-menu-memory.dom.test.types.mts'

declare const AbortSignal: {
  timeout(milliseconds: number): LoadSignal
}

let signals: WeakRef<LoadSignal>[]
let timeout: MockInstance<typeof AbortSignal.timeout>

beforeEach(() => {
  signals = []
  ControllableImage.mode = 'never'
  ControllableImage.instances = []
  vi.stubGlobal('Image', ControllableImage)
  vi.stubGlobal('ResizeObserver', MockResizeObserver)
  timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
    const signal: LoadSignal = {
      addEventListener(name: 'abort', listener: () => void): void {
        this[name] = listener
      },
    }

    signals.push(new WeakRef(signal))

    return signal
  })
})

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

afterAll(restoreImageDecode)

it('opens after the loading limit even if the browser freed memory meanwhile', async (): Promise<void> => {
  const view = await openTownMenu()
  const opening = view.menu.open()

  timeout.mockClear()
  await freeMemory()

  if (signals[0] === undefined) {
    throw new Error('Missing town loading signal reference')
  }

  const signal = signals[0].deref()

  expect(signal).toBeDefined()
  expect(view.openSheet).not.toHaveBeenCalled()

  if (signal === undefined || typeof signal.abort !== 'function') {
    throw new Error('Missing active town loading limit')
  }

  signal.abort()
  await opening

  expect(view.openSheet).toHaveBeenCalledOnce()
})

it('lets the browser free the loading limit once the artwork is ready', async (): Promise<void> => {
  const view = await openTownMenu()
  const opening = view.menu.open()

  for (const image of ControllableImage.instances) image.onload?.()

  await opening
  timeout.mockClear()
  await freeMemory()

  if (signals[0] === undefined) {
    throw new Error('Missing town loading signal reference')
  }

  expect(signals[0].deref()).toBeUndefined()
  expect(view.openSheet).toHaveBeenCalledOnce()
})
