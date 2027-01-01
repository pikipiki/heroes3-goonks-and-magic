import { expect, it, vi } from 'vitest'
import {
  layoutCounterLosses,
  overlaps,
  paintEnemyLosses,
  spellUnitEstimates,
} from '../../web/ui/battle-losses.mjs'

const lossOf = (stackId: number) => ({
  unit: { stackId },
  label: '(−1)',
  w: 20,
  h: 12,
})

it('moves a loss label beside its counter when its previous side is gone', () => {
  const counter = { stackId: 1, x: 40, y: 40, w: 20, h: 13 }
  const previous = [
    { ...lossOf(1), x: 0, y: 0, side: 'below-90', badge: counter },
  ]
  const { placed, hidden } = layoutCounterLosses(
    [lossOf(1)],
    { x: 0, y: 0, w: 200, h: 100 },
    [counter],
    previous,
  )

  expect(placed.map((place) => [place.side, place.x])).toEqual([['right', 61]])
  expect(hidden).toEqual([])
})

it('keeps separate labels and names the hidden ones on a crowded field', () => {
  const stacks = Array.from({ length: 12 }, (_stack, index) => index)
  const counters = stacks.map((stackId) => ({
    stackId,
    x: 20 + (stackId % 4) * 21,
    y: 20 + Math.floor(stackId / 4) * 14,
    w: 20,
    h: 13,
  }))
  const { placed, hidden } = layoutCounterLosses(
    stacks.map(lossOf),
    { x: 0, y: 0, w: 120, h: 80 },
    counters,
  )

  expect([placed.length, hidden.length]).toEqual([8, 4])

  for (const label of placed) {
    const others = placed.filter((other) => other !== label)
    const taken = [...counters, ...others]

    expect(taken.some((box) => overlaps(label, box, 0))).toBe(false)
  }
})

it('ignores a spell effect that the engine did not publish as whole numbers', () => {
  const casting = {
    mode: 'battle',
    round: 1,
    spellTargeting: true,
    selectedSpellId: 5,
  }

  const labelsFor = (unitsDelta: number, hpDelta: number) =>
    spellUnitEstimates({
      ...casting,
      battleUnits: [
        {
          stackId: 1,
          count: 4,
          spellEstimate: { spellId: 5, unitsDelta, hpDelta },
        },
      ],
    }).map(({ label }) => label)

  expect(labelsFor(1.5, 3)).toEqual([])
  expect(labelsFor(1, Number.NaN)).toEqual([])
  expect(labelsFor(1, 3)).toEqual(['+1'])
})

it('paints the losses on a drawing surface without a transform', () => {
  const painted: string[] = []
  const ctx = {
    font: '400 12px Georgia',
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    fillRect: vi.fn(),
    measureText: (text: string) => ({ width: text.length * 6 }),
    fillText: (text: string) => painted.push(text),
  }
  const state = {
    mode: 'battle',
    round: 1,
    canAct: true,
    activeStack: 1,
    battleUnits: [
      { stackId: 1, count: 10 },
      {
        stackId: 2,
        enemy: true,
        count: 8,
        canMeleeAt: true,
        attackLosses: { actor: 1, min: 2, max: 4 },
        countBounds: { x: 100, y: 100, w: 24, h: 13 },
      },
    ],
  }
  const field = { x: 0, y: 0, dx: 0, dy: 0, w: 400, h: 300, scale: 1 }

  paintEnemyLosses(ctx, state, field)

  expect(painted).toEqual(['(−2–4)'])
})
