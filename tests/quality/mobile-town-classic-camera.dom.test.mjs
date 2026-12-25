import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileScene, mobileShell, tapAt } from './battle-player-fixtures.mjs'
import { setupUser, touchGestures } from './mobile-user-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

async function dragTownCanvas(canvas, start, end) {
  const finger = touchGestures(setupUser(), canvas)

  await finger.press(start.x, start.y)
  await finger.move(end.x, end.y)
  await finger.release(end.x, end.y)
}

it('pans a cropped native town and ignores drags or border taps in the whole view', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')

  const root = mobileShell()
  const scene = mobileScene()

  scene.setPointerCapture = vi.fn()
  setElementSize(root, 844, 390)
  setElementSize(scene, 604, 330, 48)

  const draw = scene.getContext('2d').drawImage
  const pointer = environment.runtime._vcmiMobilePointer

  sendState(
    {
      mode: 'town',
      turn: true,
      townName: 'Factory',
      townFaction: 'hota:factory',
    },
    environment,
  )

  const zoom = screen.getByRole('button', { name: /Zoom/u })
  const player = setupUser()

  await player.click(zoom)
  environment.runFrame(56)

  const cropped = draw.mock.lastCall

  expect(cropped[1]).toBeGreaterThan(0)
  expect(cropped[3]).toBeLessThan(800)

  const dragStart = { x: 220, y: 210 }
  const dragEnd = { x: 300, y: 210 }

  await dragTownCanvas(scene, dragStart, dragEnd)
  environment.runFrame(64)

  expect(draw.mock.lastCall[1]).toBeLessThan(cropped[1])

  await player.click(zoom)
  environment.runFrame(80)

  const whole = draw.mock.lastCall

  expect(whole.slice(1, 5)).toEqual([0, 0, 800, 374])

  await dragTownCanvas(scene, dragStart, dragEnd)
  environment.runFrame(96)

  expect(draw.mock.lastCall).toEqual(whole)

  await tapAt(scene, 302, 53)

  expect(pointer).not.toHaveBeenCalled()

  await tapAt(scene, 302, 213)

  expect(pointer).toHaveBeenCalledExactlyOnceWith(400, 187, 1)
})
