import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  installScreenComponents().dispose()
  environment.restore()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

function tapNativePosition(surface, position, source) {
  const [
    canvas,
    left,
    top,
    width,
    height,
    paintX,
    paintY,
    paintWidth,
    paintHeight,
  ] = surface
    .getContext('2d')
    .drawImage.mock.calls.findLast(([canvas]) => canvas === source)
  expect(canvas).toBe(source)
  const viewport = surface.getBoundingClientRect()
  for (const type of ['pointerdown', 'pointerup']) {
    const pointer = new MouseEvent(type, {
      bubbles: true,
      clientX:
        viewport.left + paintX + ((position.x - left) * paintWidth) / width,
      clientY:
        viewport.top + paintY + ((position.y - top) * paintHeight) / height,
    })
    Object.defineProperty(pointer, 'pointerId', { value: 1 })
    surface.dispatchEvent(pointer)
  }
}

it('rejects an illegal spell target and sends one command for a legal target', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  const app = document.querySelector('#mobile-app')
  const scene = app.querySelector('#mobile-scene')
  setElementSize(app, 844, 390)
  setElementSize(scene, 640, 320, 48, 0)
  scene.setPointerCapture = vi.fn()
  scene.hasPointerCapture = vi.fn(() => true)
  scene.releasePointerCapture = vi.fn()
  const illegal = { hex: 12, x: 220, y: 240, spellTarget: false }
  const legal = { hex: 36, x: 440, y: 240, spellTarget: true }
  const ally = { stackId: 1, id: 1, name: 'Archer', count: 10, x: 220, y: 240 }
  const enemy = {
    stackId: 2,
    id: 2,
    name: 'Goblin',
    count: 4,
    enemy: true,
    x: 440,
    y: 240,
  }
  sendState(
    {
      mode: 'battle',
      round: 1,
      turn: true,
      canAct: true,
      heroHasSpellbook: true,
      heroCanCast: true,
      activeStack: 1,
      activeUnit: ally,
      spellTargeting: true,
      selectedSpell: 'Projectile magique',
      battleUnits: [ally, enemy],
      battleCells: [illegal, legal],
    },
    environment,
  )
  vi.advanceTimersByTime(450)
  environment.runFrame(500)
  environment.runFrame(520)

  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  tapNativePosition(scene, illegal, environment.canvas)
  expect(command).not.toHaveBeenCalled()
  expect(app.querySelector('.toast-mobile').textContent).toContain(
    'This spell cannot target that unit or hex.',
  )

  tapNativePosition(scene, legal, environment.canvas)
  tapNativePosition(scene, legal, environment.canvas)
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, 36, 0, 0, 0)
})
