import { afterEach, expect, it, vi } from 'vitest'

import {
  askForTilt,
  hasReliefGraphics,
} from '../../generated/web/relief-device.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('recognises a browser with 3D graphics', () => {
  expect(hasReliefGraphics()).toBe(false)

  vi.stubGlobal('WebGL2RenderingContext', vi.fn())

  expect(hasReliefGraphics()).toBe(true)
})

it('asks for the tilt only where the phone requires it', async () => {
  const requestPermission = vi.fn(() => Promise.resolve('granted'))

  await expect(askForTilt()).resolves.toBeUndefined()

  vi.stubGlobal('DeviceOrientationEvent', vi.fn())

  await expect(askForTilt()).resolves.toBeUndefined()

  vi.stubGlobal(
    'DeviceOrientationEvent',
    Object.assign(vi.fn(), { requestPermission }),
  )
  await askForTilt()

  expect(requestPermission).toHaveBeenCalledOnce()
})

it('keeps the display when the player refuses the tilt', async () => {
  const requestPermission = vi.fn(() => Promise.reject(new Error('refused')))

  vi.stubGlobal(
    'DeviceOrientationEvent',
    Object.assign(vi.fn(), { requestPermission }),
  )

  await expect(askForTilt()).resolves.toBeUndefined()
})
