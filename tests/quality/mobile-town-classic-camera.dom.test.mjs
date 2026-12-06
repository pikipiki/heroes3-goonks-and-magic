import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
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

function dragTownCanvas(canvas, start, end) {
  sendTownPointer(canvas, 'pointerdown', start.x, start.y)
  sendTownPointer(canvas, 'pointermove', end.x, end.y)
  sendTownPointer(canvas, 'pointerup', end.x, end.y)
}

function sendTownPointer(canvas, type, clientX, clientY) {
  const pointer = new MouseEvent(type, { clientX, clientY, bubbles: true })
  Object.defineProperty(pointer, 'pointerId', { value: 1 })
  canvas.dispatchEvent(pointer)
}

it('pans a cropped native town and ignores drags or border taps in the whole view', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const scene = root.querySelector('#mobile-scene')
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
  const zoom = root.querySelector('.town-zoom-control')
  expect(zoom.hidden).toBe(false)
  zoom.click()
  environment.runFrame(56)
  const cropped = draw.mock.lastCall
  expect(cropped[1]).toBeGreaterThan(0)
  expect(cropped[3]).toBeLessThan(800)
  const dragStart = { x: 220, y: 210 }
  const dragEnd = { x: 300, y: 210 }
  dragTownCanvas(scene, dragStart, dragEnd)
  environment.runFrame(64)
  expect(draw.mock.lastCall[1]).toBeLessThan(cropped[1])

  zoom.click()
  environment.runFrame(80)
  const whole = draw.mock.lastCall
  expect(whole.slice(1, 5)).toEqual([0, 0, 800, 374])
  dragTownCanvas(scene, dragStart, dragEnd)
  environment.runFrame(96)
  expect(draw.mock.lastCall).toEqual(whole)

  sendTownPointer(scene, 'pointerdown', 302, 53)
  sendTownPointer(scene, 'pointerup', 302, 53)
  expect(pointer).not.toHaveBeenCalled()
  sendTownPointer(scene, 'pointerdown', 302, 213)
  sendTownPointer(scene, 'pointerup', 302, 213)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(400, 187, 1)
})
