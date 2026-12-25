import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { freeMemory } from './memory-fixture.mjs'
import {
  ControllableImage,
  MockResizeObserver,
  restoreImageDecode,
} from './town-building-menu-fixtures.mjs'
import { openTownMenu } from './town-menu-player-fixtures.mjs'

let signals
let timeout

beforeEach(() => {
  signals = []
  ControllableImage.mode = 'never'
  ControllableImage.instances = []
  vi.stubGlobal('Image', ControllableImage)
  vi.stubGlobal('ResizeObserver', MockResizeObserver)
  timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
    const signal = {
      addEventListener(name, listener) {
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

it('opens after the loading limit even if the browser freed memory meanwhile', async () => {
  const view = await openTownMenu()
  const opening = view.menu.open()

  timeout.mockClear()
  await freeMemory()

  const signal = signals[0].deref()

  expect(signal).toBeDefined()
  expect(view.openSheet).not.toHaveBeenCalled()

  signal.abort()
  await opening

  expect(view.openSheet).toHaveBeenCalledOnce()
})

it('lets the browser free the loading limit once the artwork is ready', async () => {
  const view = await openTownMenu()
  const opening = view.menu.open()

  for (const image of ControllableImage.instances) image.onload?.()

  await opening
  timeout.mockClear()
  await freeMemory()

  expect(signals[0].deref()).toBeUndefined()
  expect(view.openSheet).toHaveBeenCalledOnce()
})
