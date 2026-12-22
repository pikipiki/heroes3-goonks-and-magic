import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  context,
  mountView as mountWith,
  pointer,
  releaseViews,
  readyCanvas,
  size,
} from './battle-dual-view-fixtures.mjs'

const painters = vi.hoisted(() => ({
  floor: vi.fn(),
  action: vi.fn(),
  siege: vi.fn(),
  losses: vi.fn(),
  lossText: vi.fn(() => 'Losses: 3'),
  guidance: vi.fn(() => ({
    shotTargets: [],
    meleeTargets: [],
    spellTargets: [1],
    beneficialTargets: [1, 2],
    invalidSpellTargets: [3],
  })),
  active: vi.fn(),
  shots: vi.fn(),
  melee: vi.fn(),
  spells: vi.fn(),
  selected: vi.fn(),
}))

vi.mock('../../web/battle-floor.mjs', () => ({
  paintBattleFloor: painters.floor,
}))
vi.mock('../../web/battle-director.mjs', () => ({
  paintBattleAction: painters.action,
}))
vi.mock('../../web/battle-siege.mjs', () => ({
  siegeTargets: vi.fn(),
  paintSiegeTargets: painters.siege,
}))
vi.mock('../../web/ui/battle-losses.mjs', () => ({
  paintEnemyLosses: painters.losses,
  enemyLossDescription: painters.lossText,
}))
vi.mock('../../web/battle-guidance.mjs', () => ({
  battleGuidance: painters.guidance,
  paintActiveCreature: painters.active,
  paintShotTargets: painters.shots,
  paintMeleeTargets: painters.melee,
  paintSpellTargets: painters.spells,
  paintSelectedTile: painters.selected,
}))

const { createBattleDualView } = await import('../../web/battle-dual-view.mjs')

const mountView = (options) => mountWith(createBattleDualView, options)

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
})

afterEach(() => {
  releaseViews()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  document.head.innerHTML = ''
})

it('focuses the tapped battlefield point and ignores drags or foreign pointers', () => {
  const view = mountView()
  readyCanvas(view)
  view.canvas.dispatchEvent(pointer('pointerdown'))
  expect(view.canvas.setPointerCapture).toHaveBeenCalledWith(1)
  view.canvas.dispatchEvent(pointer('pointermove', { pointerId: 2 }))
  view.canvas.dispatchEvent(pointer('pointermove', { clientX: 199 }))
  view.canvas.dispatchEvent(pointer('pointerup', { pointerId: 2 }))
  view.canvas.dispatchEvent(pointer('pointerup'))
  expect(view.onFocus).toHaveBeenCalledWith(
    { x: 400, y: 276 },
    { x: 400, y: 307 },
  )
  view.canvas.dispatchEvent(pointer('pointerdown'))
  view.canvas.dispatchEvent(pointer('pointermove', { clientX: 220 }))
  view.canvas.dispatchEvent(pointer('pointerup', { clientX: 220 }))
  expect(view.onFocus).toHaveBeenCalledOnce()
  view.canvas.dispatchEvent(pointer('pointerdown', { isPrimary: false }))
  view.canvas.dispatchEvent(pointer('pointerdown', { button: 2 }))
  view.canvas.dispatchEvent(pointer('pointerup'))
  expect(view.onFocus).toHaveBeenCalledOnce()
  view.canvas.dispatchEvent(pointer('pointerdown', { clientY: 271 }))
  view.canvas.dispatchEvent(pointer('pointerup', { clientY: 271 }))
  expect(view.onFocus).toHaveBeenLastCalledWith({ x: 400, y: 555 }, null)
})

it('cancels presses, ignores stale geometry and keeps arrows inside the field', () => {
  const view = mountView()
  readyCanvas(view)
  for (const cancel of ['pointercancel', 'lostpointercapture']) {
    view.canvas.dispatchEvent(pointer('pointerdown'))
    view.canvas.dispatchEvent(new Event(cancel))
    view.canvas.dispatchEvent(pointer('pointerup'))
  }
  view.canvas.dispatchEvent(pointer('pointerdown'))
  window.dispatchEvent(new Event('blur'))
  view.canvas.dispatchEvent(pointer('pointerup'))
  view.canvas.dispatchEvent(pointer('pointerdown'))
  document.dispatchEvent(new Event('visibilitychange'))
  view.canvas.dispatchEvent(pointer('pointerup'))
  view.canvas.dispatchEvent(pointer('pointerdown'))
  view.canvas.getBoundingClientRect.mockReturnValue({
    left: 5,
    top: 0,
    width: 390,
    height: 271,
    right: 395,
    bottom: 271,
  })
  view.canvas.dispatchEvent(pointer('pointerup'))
  view.canvas.getBoundingClientRect.mockReturnValue({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    right: 0,
    bottom: 0,
  })
  view.canvas.dispatchEvent(pointer('pointerdown'))
  view.canvas.dispatchEvent(pointer('pointerup'))
  expect(view.onFocus).not.toHaveBeenCalled()

  const key = (name) => {
    const event = new KeyboardEvent('keydown', { key: name, cancelable: true })
    view.canvas.dispatchEvent(event)
    return event.defaultPrevented
  }
  expect(key('Enter')).toBe(false)
  expect(key('ArrowLeft')).toBe(true)
  expect(view.onFocus).toHaveBeenLastCalledWith({ x: 312, y: 277.5 })
  view.dual.paint(
    { width: 800, height: 600 },
    { x: 0, y: 0, w: 100, h: 100 },
    null,
    null,
  )
  key('ArrowUp')
  expect(view.onFocus).toHaveBeenLastCalledWith({ x: 50, y: 0 })
  view.dual.paint(
    { width: 800, height: 600 },
    { x: 700, y: 500, w: 100, h: 100 },
    null,
    null,
  )
  key('ArrowRight')
  expect(view.onFocus).toHaveBeenLastCalledWith({ x: 800, y: 550 })
  key('ArrowDown')
  expect(view.onFocus).toHaveBeenLastCalledWith({ x: 750, y: 555 })
  view.setView('close')
  view.dual.sync()
  expect(key('ArrowLeft')).toBe(false)
  view.canvas.dispatchEvent(pointer('pointerdown'))
  view.canvas.dispatchEvent(pointer('pointerup'))
  expect(view.onFocus).toHaveBeenCalledTimes(4)
})

it('ignores arrows before the first paint and taps after leaving the dual layout', () => {
  const subscription = vi.spyOn(window, 'addEventListener')
  const view = mountView()
  view.dual.sync()
  view.canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
  readyCanvas(view)
  const canvas = view.canvas
  const blur = subscription.mock.calls.find(([type]) => type === 'blur')
  const signal = blur[2].signal
  canvas.hasPointerCapture = vi.fn(() => true)
  canvas.releasePointerCapture = vi.fn()
  view.canvas.dispatchEvent(pointer('pointerdown'))
  view.setView('close')
  view.dual.sync()
  expect(canvas.releasePointerCapture).toHaveBeenCalledWith(1)
  expect(signal.aborted).toBe(true)
  view.setView('whole')
  view.dual.sync()
  expect(view.currentCanvas).not.toBe(canvas)
  view.canvas.dispatchEvent(pointer('pointerup'))
  expect(view.onFocus).not.toHaveBeenCalled()
})
