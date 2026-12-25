import { screen, userEvent } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  context,
  mountView as mountWith,
  releaseViews,
  readyCanvas,
  size,
} from './battle-dual-view-fixtures.mjs'
import {
  changePageVisibility,
  losePointerCapture,
  signalWindow,
} from './browser-signal-fixtures.mjs'
import { touchGestures } from './mobile-user-fixtures.mjs'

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

const actionScreen = () =>
  screen.getByRole('group', { name: /^(?:Écran d’action|Action view)\./u })

function strategicTouch(canvas) {
  const user = userEvent.setup()

  return { user, ...touchGestures(user, canvas) }
}

async function tap(touch, clientX = 195, clientY = 135) {
  await touch.press(clientX, clientY)
  await touch.release(clientX, clientY)
}

function measured(left, width, height) {
  return { left, top: 0, width, height, right: left + width, bottom: height }
}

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

it('focuses the tapped battlefield point and ignores drags or foreign pointers', async () => {
  const view = mountView()

  readyCanvas(view)

  const canvas = actionScreen()
  const touch = strategicTouch(canvas)
  const finger = await touch.press(195, 135)

  expect(canvas.setPointerCapture).toHaveBeenCalledExactlyOnceWith(finger)

  await touch.press(300, 135, 'TouchB')

  expect(canvas.setPointerCapture).toHaveBeenCalledOnce()

  await touch.move(340, 135, 'TouchB')
  await touch.move(199, 135)
  await touch.liftSecondFinger(340, 135)

  expect(view.onFocus).not.toHaveBeenCalled()

  await touch.release(195, 135)

  expect(view.onFocus).toHaveBeenCalledExactlyOnceWith(
    { x: 400, y: 276 },
    { x: 400, y: 307 },
  )

  await touch.press(195, 135)
  await touch.move(220, 135)
  await touch.release(220, 135)

  expect(view.onFocus).toHaveBeenCalledOnce()

  await touch.user.pointer({
    keys: '[MouseRight]',
    target: canvas,
    coords: { clientX: 195, clientY: 135 },
  })

  expect(view.onFocus).toHaveBeenCalledOnce()

  await tap(touch, 195, 271)

  expect(view.onFocus).toHaveBeenLastCalledWith({ x: 400, y: 555 }, null)
})

it('cancels presses and ignores stale geometry', async () => {
  const view = mountView()

  readyCanvas(view)

  const canvas = actionScreen()
  const touch = strategicTouch(canvas)
  const interruptions = [
    touch.cancel,
    () => losePointerCapture(canvas),
    () => signalWindow('blur'),
    () => changePageVisibility(true),
    () => canvas.getBoundingClientRect.mockReturnValue(measured(5, 390, 271)),
  ]

  for (const interrupt of interruptions) {
    await touch.press(195, 135)
    interrupt()
    await touch.release(195, 135)

    expect(view.onFocus).not.toHaveBeenCalled()
  }

  changePageVisibility(false)
  canvas.getBoundingClientRect.mockReturnValue(measured(0, 0, 0))
  await tap(touch)

  expect(view.onFocus).not.toHaveBeenCalled()

  canvas.getBoundingClientRect.mockReturnValue(measured(0, 390, 271))
  await tap(touch)

  expect(view.onFocus).toHaveBeenCalledOnce()
})

it('keeps arrows inside the field and leaves the detail layout alone', async () => {
  const view = mountView()

  readyCanvas(view)

  const canvas = actionScreen()
  const touch = strategicTouch(canvas)
  let handled

  document.addEventListener('keydown', (event) => {
    handled = event.defaultPrevented
  })

  const key = async (name) => {
    canvas.focus()
    await touch.user.keyboard(`{${name}}`)

    return handled
  }

  const showDetail = (left, top) =>
    view.dual.paint(
      { width: 800, height: 600 },
      { x: left, y: top, w: 100, h: 100 },
      null,
      null,
    )

  expect(await key('Enter')).toBe(false)
  expect(await key('ArrowLeft')).toBe(true)
  expect(view.onFocus).toHaveBeenLastCalledWith({ x: 312, y: 277.5 })

  showDetail(0, 0)
  await key('ArrowUp')

  expect(view.onFocus).toHaveBeenLastCalledWith({ x: 50, y: 0 })

  showDetail(700, 500)
  await key('ArrowRight')

  expect(view.onFocus).toHaveBeenLastCalledWith({ x: 800, y: 550 })

  await key('ArrowDown')

  expect(view.onFocus).toHaveBeenLastCalledWith({ x: 750, y: 555 })

  view.setView('close')
  view.dual.sync()

  expect(screen.queryByRole('group')).toBeNull()

  await key('ArrowLeft')
  await tap(touch)

  expect(view.onFocus).toHaveBeenCalledTimes(4)
})

it('ignores arrows before the first paint and taps after leaving the dual layout', async () => {
  const subscription = vi.spyOn(window, 'addEventListener')
  const view = mountView()

  view.dual.sync()

  const canvas = actionScreen()
  const touch = strategicTouch(canvas)

  canvas.focus()
  await touch.user.keyboard('{ArrowLeft}')

  expect(view.onFocus).not.toHaveBeenCalled()

  readyCanvas(view)

  const blur = subscription.mock.calls.find(
    ([type, , options]) => type === 'blur' && options?.signal,
  )
  const signal = blur[2].signal

  canvas.hasPointerCapture = vi.fn(() => true)
  canvas.releasePointerCapture = vi.fn()

  const finger = await touch.press(195, 135)

  view.setView('close')
  view.dual.sync()

  expect(canvas.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(finger)
  expect(signal.aborted).toBe(true)

  view.setView('whole')
  view.dual.sync()

  expect(actionScreen()).not.toBe(canvas)

  await touch.release(195, 135)

  expect(view.onFocus).not.toHaveBeenCalled()
})
