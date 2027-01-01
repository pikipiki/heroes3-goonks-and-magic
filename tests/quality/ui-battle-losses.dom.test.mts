import { it, expect, vi, afterEach } from 'vitest'
import {
  enemyLossEstimates,
  spellUnitEstimates,
  formatEnemyLosses,
  enemyLossDescription,
  overlaps,
  layoutCounterLosses,
  paintEnemyLosses,
} from '../../web/ui/battle-losses.mjs'
import { setBattleLossEstimates } from '../../web/battle-preferences.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  announceGameEvent,
  changeStorageElsewhere,
} from './browser-signal-fixtures.mts'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.restoreAllMocks()
  localeSession.language = defaultLanguage
  localStorage.clear()
  announceGameEvent('goonk-battle-loss-preference')
})

function sampleBattleState(overrides = {}) {
  return {
    mode: 'battle',
    turn: true,
    canAct: true,
    round: 1,
    animating: false,
    activeStack: 1,
    activeUnit: { stackId: 1, controlled: true },
    battleUnits: [
      { stackId: 1, enemy: false, count: 10, name: 'Pikeman' },
      {
        stackId: 2,
        enemy: true,
        count: 8,
        name: 'Imp',
        canMeleeAt: true,
        attackLosses: { actor: 1, min: 2, max: 4 },
        countBounds: { x: 100, y: 100, w: 24, h: 13 },
      },
      {
        stackId: 3,
        enemy: true,
        count: 5,
        name: 'Gog',
        canShootAt: true,
        attackLosses: { actor: 1, min: 3, max: 3 },
        countBounds: { x: 160, y: 100, w: 24, h: 13 },
      },
      {
        stackId: 4,
        enemy: true,
        count: 5,
        name: 'Bad',
        canMeleeAt: true,
        attackLosses: { actor: 1, min: 1, max: 9 },
      },
    ],
    ...overrides,
  }
}

it('computes enemy attack and spell loss estimates and descriptions across locales', () => {
  expect(formatEnemyLosses({ min: 3, max: 3 })).toBe('−3')
  expect(formatEnemyLosses({ min: 1, max: 4 })).toBe('−1–4')
  expect(
    overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 11, y: 0, w: 10, h: 10 }),
  ).toBe(true)
  expect(
    overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 10, h: 10 }, 0),
  ).toBe(false)

  expect(enemyLossEstimates(sampleBattleState(), false)).toEqual([])
  expect(enemyLossEstimates(sampleBattleState({ mode: 'map' }), true)).toEqual(
    [],
  )
  expect(
    enemyLossEstimates(sampleBattleState({ tacticsMode: true }), true),
  ).toEqual([])
  expect(
    enemyLossEstimates(sampleBattleState({ activeStack: 99 }), true),
  ).toEqual([])
  expect(
    enemyLossEstimates(
      sampleBattleState({ activeUnit: undefined, activeStack: 2 }),
      true,
    ),
  ).toEqual([])
  expect(
    enemyLossEstimates(
      { mode: 'battle', canAct: true, round: 1, activeStack: 1 },
      true,
    ),
  ).toEqual([])

  const attackEntries = enemyLossEstimates(sampleBattleState(), true)

  expect(attackEntries.map((entry) => entry.label)).toEqual(['−2–4', '−3'])

  localeSession.language = 'en'

  expect(enemyLossDescription(sampleBattleState())).toContain(
    'Estimated enemy casualties',
  )
  expect(enemyLossDescription({ mode: 'map' })).toBe('')
})

it('computes spell unit estimates and respects storage preference updates', () => {
  const spellState = {
    mode: 'battle',
    turn: true,
    canAct: true,
    round: 1,
    spellTargeting: true,
    selectedSpellId: 12,
    battleUnits: [
      {
        stackId: 1,
        count: 5,
        name: 'Angel',
        spellEstimate: { spellId: 12, unitsDelta: 0, hpDelta: 30 },
      },
      {
        stackId: 2,
        count: 5,
        name: 'Monk',
        spellEstimate: { spellId: 12, unitsDelta: 2, hpDelta: 0 },
      },
      {
        stackId: 3,
        count: 5,
        name: 'Imp',
        spellEstimate: { spellId: 12, unitsDelta: -2, hpDelta: -8 },
      },
      {
        stackId: 4,
        count: 5,
        name: 'Zero',
        spellEstimate: { spellId: 12, unitsDelta: 0, hpDelta: 0 },
      },
      {
        stackId: 5,
        count: 1,
        name: 'Over',
        spellEstimate: { spellId: 12, unitsDelta: -3, hpDelta: -30 },
      },
      {
        stackId: 6,
        count: 5,
        name: 'Wrong',
        spellEstimate: { spellId: 99, unitsDelta: -1, hpDelta: -5 },
      },
    ],
  }

  expect(spellUnitEstimates({ mode: 'battle', turn: false })).toEqual([])
  expect(
    spellUnitEstimates({ mode: 'battle', turn: true, spellTargeting: true }),
  ).toEqual([])

  localeSession.language = 'fr'

  const spellEntries = enemyLossEstimates(spellState, true)

  expect(spellEntries.map((entry) => [entry.label, entry.kind])).toEqual([
    ['+30 PV', 'gain'],
    ['+2', 'gain'],
    ['−2', 'loss'],
  ])
  expect(enemyLossDescription(spellState)).toContain('Effet du sort estimé')

  setBattleLossEstimates(false)
  changeStorageElsewhere('heroes-goonk.battle-loss-estimates')

  expect(enemyLossEstimates(sampleBattleState())).toEqual([])
})

it('lays out counter losses with history, collisions and paints rotated/cached canvases', () => {
  const bounds = { x: 0, y: 0, w: 200, h: 120 }
  const counters = [
    { stackId: 2, x: 50, y: 50, w: 24, h: 13 },
    { stackId: 3, x: 75, y: 50, w: 24, h: 13 },
  ]
  const entries = [
    { unit: { stackId: 3 }, label: '(−3)', kind: 'loss', w: 20, h: 12 },
    { unit: { stackId: 2 }, label: '(−2)', kind: 'loss', w: 20, h: 12 },
    { unit: { stackId: 9 }, label: '(−1)', kind: 'loss', w: 20, h: 12 },
  ]
  const firstLayout = layoutCounterLosses(entries, bounds, counters)

  expect(firstLayout.placed).toHaveLength(2)
  expect(firstLayout.hidden).toHaveLength(1)

  const secondLayout = layoutCounterLosses(
    entries,
    bounds,
    counters,
    firstLayout.placed,
  )

  expect(secondLayout.placed).toHaveLength(2)

  const tightBounds = { x: 0, y: 0, w: 24, h: 13 }
  const tightResult = layoutCounterLosses(
    [
      { unit: { stackId: 2 }, label: '(−1)', kind: 'loss', w: 20, h: 12 },
      { unit: { stackId: 3 }, label: '(−1)', kind: 'loss', w: 20, h: 12 },
    ],
    tightBounds,
    [
      { stackId: 2, x: 0, y: 0, w: 24, h: 13 },
      { stackId: 3, x: 0, y: 0, w: 24, h: 13 },
    ],
  )

  expect(tightResult.placed).toHaveLength(0)
})

function createMockLossCtx(canvas: HTMLCanvasElement) {
  return {
    canvas,
    font: '12px serif',
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    measureText: (txt: string) => ({ width: txt.length * 6 }),
    getTransform: () => ({ a: 0, b: 1, c: -1, d: 0 }),
    setTransform: vi.fn(),
  }
}

it('paints enemy and spell losses onto rotated, cached and headless canvases', () => {
  const canvas = document.createElement('canvas')

  canvas.width = 400
  canvas.height = 300
  Object.defineProperty(canvas, 'clientWidth', {
    configurable: true,
    value: 200,
  })
  Object.defineProperty(canvas, 'clientHeight', {
    configurable: true,
    value: 150,
  })
  document.body.append(canvas)

  const ctx = createMockLossCtx(canvas)

  const layout = { x: 0, y: 0, dx: 0, dy: 0, w: 400, h: 300, scale: 1 }

  expect(paintEnemyLosses(ctx, { mode: 'map' }, layout)).toEqual([])

  const state = sampleBattleState()
  const placedOne = paintEnemyLosses(ctx, state, layout)
  const placedTwo = paintEnemyLosses(ctx, state, layout)

  expect(placedOne).toHaveLength(2)
  expect(placedTwo).toHaveLength(2)
  expect(ctx.setTransform).toHaveBeenCalled()

  const headlessCtx = {
    font: 'badfont',
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    measureText: () => ({ width: 18 }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1 }),
  }
  const spellState = {
    mode: 'battle',
    turn: true,
    canAct: true,
    round: 1,
    spellTargeting: true,
    selectedSpellId: 5,
    battleUnits: [
      {
        stackId: 2,
        count: 4,
        name: 'Ally',
        spellEstimate: { spellId: 5, unitsDelta: 1, hpDelta: 10 },
      },
    ],
  }
  const paintedSpell = paintEnemyLosses(headlessCtx, spellState, layout, {
    occlusion: [{ kind: 'count', stackId: 2, x: 50, y: 50, w: 24, h: 0 }],
  })

  expect(paintedSpell).toHaveLength(1)

  const zeroCanvas = document.createElement('canvas')

  zeroCanvas.width = 400
  zeroCanvas.height = 300

  const zeroCtx = {
    ...ctx,
    canvas: zeroCanvas,
    setTransform: vi.fn(),
  }

  paintEnemyLosses(zeroCtx, state, {
    ...layout,
    project: (point) => ({ x: point.x, y: point.y }),
  })

  expect(zeroCtx.setTransform).toHaveBeenCalledWith(1, 0, 0, 1, 0, 0)
})

it('estimates nothing without units and falls back on unreadable spacing tokens', () => {
  expect(
    spellUnitEstimates({ mode: 'battle', spellTargeting: true, round: 1 }),
  ).toEqual([])

  const canvas = document.createElement('canvas')

  canvas.style.setProperty('--ui-space-2', 'auto')

  const ctx = createMockLossCtx(canvas)

  document.body.append(canvas)

  const layout = { dx: 0, dy: 0, x: 0, y: 0, w: 800, h: 600, scale: 1 }

  expect(
    paintEnemyLosses(ctx, sampleBattleState(), layout).length,
  ).toBeGreaterThan(0)

  canvas.remove()
})
