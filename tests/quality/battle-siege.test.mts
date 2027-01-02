import { describe, expect, it, vi } from 'vitest'
import {
  paintSiegeTargets,
  paintVerticalFortifications,
  siegePickerTargets,
  siegeTargets,
} from '../../web/battle-siege.mjs'

import type { TowerBrush } from '../../src/browser/battle-siege.types.mts'
import type { BattlePoint } from '../../src/browser/battle-state.mjs'

function createCanvasContext(): TowerBrush<{ name: string }> {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    drawImage: vi.fn(),
  }
}

describe('siegeTargets and siegePickerTargets', () => {
  it('filters attackable wall targets and chooses catapult, mixed, or unit-only picker lists', () => {
    expect(siegeTargets({})).toEqual([])

    const state = {
      battleCells: [
        { x: 10, y: 20, siegeTarget: true, actionLabel: 'Attack' },
        { x: 30, y: 40, siegeTarget: true, actionLabel: 'Move' },
        { x: 50, y: 60, siegeTarget: false, actionLabel: 'Attack' },
      ],
    }
    const walls = siegeTargets(state)

    expect(walls).toHaveLength(1)
    expect(walls[0]).toMatchObject({
      enemy: true,
      name: 'Wall section 1',
      count: '',
      siege: true,
    })

    const units = [{ id: 1, name: 'Archer' }]

    expect(siegePickerTargets(state, units, { allies: true })).toBe(units)
    expect(siegePickerTargets({ ...state, spellTargeting: true }, units)).toBe(
      units,
    )
    expect(
      siegePickerTargets({ ...state, creatureSpellTargeting: true }, units),
    ).toBe(units)
    expect(siegePickerTargets({ battleCells: [] }, units)).toBe(units)
    expect(
      siegePickerTargets(
        { ...state, activeUnit: { key: 'core:catapult' } },
        units,
      ),
    ).toEqual(walls)
    expect(
      siegePickerTargets(
        { ...state, activeUnit: { key: 'core:cyclops' } },
        units,
      ),
    ).toEqual([...units, ...walls])
  })
})

describe('paintSiegeTargets and paintVerticalFortifications', () => {
  it('paints target crosshairs, masonry walls, towers, and intact, damaged, opened, and fallen gates', () => {
    const ctx = createCanvasContext()

    const project: (cell: BattlePoint) => BattlePoint = (cell) => ({
      x: cell.x,
      y: cell.y,
    })

    paintSiegeTargets(
      ctx,
      {
        battleCells: [
          { x: 100, y: 120, siegeTarget: true, actionLabel: 'Attack' },
        ],
      },
      project,
    )

    expect(ctx.arc).toHaveBeenCalledWith(100, 120, 11, 0, Math.PI * 2)

    paintVerticalFortifications(ctx, {}, project, 1, null, [])

    expect(ctx.save).toHaveBeenCalledTimes(1)

    const baseWalls = [
      { x: 100, y: 200, siegeWall: true, wallPart: 0, wallState: 2 },
      { x: 150, y: 200, siegeWall: true, wallPart: 2, wallState: 2 },
      { x: 260, y: 200, siegeWall: true, wallPart: 3, wallState: 2 },
      { x: 310, y: 200, siegeWall: true, wallPart: 4, wallState: 0 },
    ]

    paintVerticalFortifications(
      ctx,
      {
        battleCells: [
          ...baseWalls,
          {
            x: 200,
            y: 200,
            siegeWall: true,
            wallPart: 7,
            wallState: 2,
            kind: 1,
          },
        ],
      },
      project,
      1,
      { name: 'atlas' },
      [{ index: 2, w: 60, h: 80 }],
    )

    expect(ctx.drawImage).toHaveBeenCalledTimes(1)

    paintGateStates(ctx, project)
    paintVerticalFortifications(
      ctx,
      {
        battleCells: [
          { x: 100, y: 200, siegeWall: true, wallPart: 2, wallState: 2 },
          { x: 260, y: 200, siegeWall: true, wallPart: 3, wallState: 2 },
        ],
      },
      project,
      1,
      null,
      [],
    )

    expect(ctx.fillRect).toHaveBeenCalled()
    expect(ctx.restore).toHaveBeenCalledTimes(6)
  })
})

function paintGateStates(
  context: TowerBrush<{ name: string }>,
  project: (cell: BattlePoint) => BattlePoint,
): void {
  paintVerticalFortifications(
    context,
    {
      battleCells: [
        {
          x: 200,
          y: 200,
          siegeWall: true,
          wallPart: 7,
          wallState: 1,
          kind: 1,
        },
      ],
    },
    project,
    1,
    null,
    [],
  )
  paintVerticalFortifications(
    context,
    {
      battleCells: [
        {
          x: 200,
          y: 200,
          siegeWall: true,
          wallPart: 7,
          wallState: 2,
          kind: 0,
        },
      ],
    },
    project,
    1,
    null,
    [],
  )
  paintVerticalFortifications(
    context,
    {
      battleCells: [
        {
          x: 200,
          y: 200,
          siegeWall: true,
          wallPart: 7,
          wallState: 0,
          kind: 1,
        },
      ],
    },
    project,
    1,
    null,
    [],
  )
}
