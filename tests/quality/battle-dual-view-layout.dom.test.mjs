import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setupUser, touchGestures } from './mobile-user-fixtures.mjs'
import {
  context,
  mountView as mountWith,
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

it('switches between the dual portrait layout and the native layout', () => {
  const view = mountView()

  expect(document.head.firstElementChild.href).toMatch(/battle-dual-view\.css$/)
  expect(view.currentCanvas).toBeNull()
  expect(view.dual.sync()).toBe(true)

  const canvas = view.canvas

  expect(view.dual.active).toBe(true)
  expect(view.root.dataset.battleLayout).toBe('dual')
  expect(view.root.style.getPropertyValue('--battle-overview-height')).toBe(
    '271px',
  )
  expect(view.scene.getAttribute('aria-describedby')).toBe(
    'battle-detail-description',
  )

  view.root.dataset.battleDualMode = 'legacy'
  view.dual.sync()

  expect(view.currentCanvas).toBe(canvas)
  expect(view.root.dataset.battleDualMode).toBeUndefined()

  view.setView('close')

  expect(view.dual.sync()).toBe(false)
  expect(view.root.dataset.battleLayout).toBe('native')
  expect(view.scene.hasAttribute('aria-describedby')).toBe(false)
  expect(view.currentCanvas).toBeNull()
  expect(canvas.width).toBe(0)
  expect(canvas.height).toBe(0)
  expect(view.scene.isConnected).toBe(true)

  view.state.mode = 'map'
  view.setView('whole')

  expect(view.dual.sync()).toBe(false)

  size(view.root, 900, 400)
  view.state.mode = 'battle'

  expect(view.dual.sync()).toBe(false)
})

it('estimates the play area without a play element', () => {
  const view = mountView({ play: null })

  expect(view.dual.sync()).toBe(true)

  size(view.root, 0, 0)
  vi.stubGlobal('innerHeight', 0)

  expect(view.dual.sync()).toBe(true)

  vi.stubGlobal('innerHeight', 300)

  expect(view.dual.sync()).toBe(false)

  vi.stubGlobal('window', undefined)

  expect(view.dual.sync()).toBe(true)
})

it('paints the overview with guidance, actions and losses', () => {
  const view = mountView()
  const original = { width: 800, height: 600 }

  view.dual.paint(original, null, null, null)

  expect(context.drawImage).not.toHaveBeenCalled()
  expect(
    screen.getByText('Vue rapprochée · Choisissez une case ou une cible').id,
  ).toBe('battle-detail-description')

  size(view.canvas, 390, 271)
  vi.stubGlobal('devicePixelRatio', 3)
  view.dual.paint(
    original,
    { x: 10, y: 20, w: 300, h: 200 },
    { x: 4, y: 5 },
    { label: 'Shot' },
    false,
  )

  expect(context.drawImage).toHaveBeenCalledOnce()
  expect(painters.action).toHaveBeenCalledOnce()
  expect(painters.selected).toHaveBeenCalledWith(
    context,
    { x: 4, y: 5 },
    expect.any(Object),
    view.state,
    false,
  )
  expect(painters.spells).toHaveBeenNthCalledWith(
    1,
    context,
    [1, 2],
    expect.any(Object),
  )
  expect(painters.spells).toHaveBeenNthCalledWith(
    2,
    context,
    [3],
    expect.any(Object),
    true,
  )
  expect(view.canvas.getAttribute('aria-label')).toMatch(/Losses: 3$/)

  const project = painters.siege.mock.calls[0][2]

  expect(project({ x: 0, y: 0 })).toEqual({
    x: expect.any(Number),
    y: expect.any(Number),
  })

  painters.lossText.mockReturnValueOnce('')
  painters.guidance.mockReturnValueOnce({
    shotTargets: [],
    meleeTargets: [],
    spellTargets: [],
    invalidSpellTargets: [],
  })
  vi.stubGlobal('devicePixelRatio', 0)
  view.dual.paint(original, null, null, { preview: true, label: 'Shot' })

  expect(painters.action).toHaveBeenCalledOnce()
  expect(view.canvas.getAttribute('aria-label')).toBe(
    'Action view. Tap a hex or a target to prepare an action.',
  )

  view.setView('close')
  view.dual.paint(original, null, null, null)

  expect(context.drawImage).toHaveBeenCalledTimes(2)
})

it('defaults to the whole view and taps before the first paint', async () => {
  const root = document.createElement('div')
  const scene = document.createElement('canvas')

  root.append(scene)
  document.body.append(root)
  size(root, 390, 844)

  const onFocus = vi.fn()
  const dual = createBattleDualView({
    root,
    scene,
    getState: () => ({ mode: 'battle', battleUnits: [] }),
    onFocus,
  })

  expect(dual.sync()).toBe(true)

  const canvas = screen.getByRole('group', { name: /^Écran d’action\./u })

  size(canvas, 390, 271)
  canvas.setPointerCapture = vi.fn()
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 390,
    height: 271,
    right: 390,
    bottom: 271,
  })

  const finger = touchGestures(setupUser(), canvas)

  await finger.press(195, 135)
  await finger.release(195, 135)

  expect(onFocus).toHaveBeenCalledWith({ x: 400, y: 276 }, null)

  size(root, 844, 390)
  dual.sync()
})
