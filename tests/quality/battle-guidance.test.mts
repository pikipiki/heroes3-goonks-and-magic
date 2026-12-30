import { expect, it, vi } from 'vitest'
import {
  battleGuidance,
  paintActiveCreature,
  paintMeleeTargets,
  paintSelectedTile,
  paintShotTargets,
  paintSpellTargets,
} from '../../web/battle-guidance.mjs'

import type { Mock } from 'vitest'
import type { BattleMarkMethods } from '../../src/browser/battle-mark-context.types.mts'

function makeMockCtx(): Record<BattleMarkMethods, Mock> {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillRect: vi.fn(),
    setLineDash: vi.fn(),
  }
}

it('computes battleGuidance across tactics, ranged/melee targets, spells and beneficial healers', () => {
  expect(battleGuidance({ mode: 'battle' })).toMatchObject({
    actor: null,
    ready: false,
    cells: [],
    label: 'À jouer',
  })

  const tactics = battleGuidance({
    mode: 'battle',
    canAct: true,
    tacticsMode: true,
    canEndTactics: true,
    activeStack: 1,
    battleUnits: [{ stackId: 1, enemy: false, x: 100, y: 100, occupied: [10] }],
    battleCells: [
      { hex: 10, reachable: true, x: 100, y: 100 },
      { hex: 11, reachable: true, x: 140, y: 100 },
    ],
  })

  expect(tactics.ready).toBe(true)
  expect(tactics.label).toBe('À placer')
  expect(tactics.cells).toHaveLength(1)

  const combat = battleGuidance({
    mode: 'battle',
    canAct: true,
    round: 1,
    activeStack: 1,
    activeUnit: { controlled: true, key: 'archangel' },
    battleUnits: [
      { stackId: 1, enemy: false, x: 100, y: 100 },
      { stackId: 2, enemy: false, x: 150, y: 100 },
      { stackId: 3, enemy: true, x: 300, y: 100, canShootAt: true },
      { stackId: 4, enemy: true, x: 200, y: 100, canMeleeAt: true },
    ],
    battleCells: [
      { hex: 1, x: 150, y: 100, actionLabel: 'Heal' },
      { hex: 2, x: 100, y: 100 },
    ],
  })

  expect(combat.shotTargets).toHaveLength(1)
  expect(combat.meleeTargets).toHaveLength(1)
  expect(combat.beneficialTargets).toHaveLength(1)

  const abilityHealer = battleGuidance({
    mode: 'battle',
    canAct: true,
    round: 1,
    activeStack: 1,
    activeUnit: { controlled: true, abilities: ['Beneficial aura'] },
    battleUnits: [
      { stackId: 1, enemy: false, x: 100, y: 100 },
      { stackId: 2, enemy: false, x: 150, y: 100 },
    ],
    battleCells: [],
  })

  expect(abilityHealer.beneficialTargets).toHaveLength(1)

  const spellState = battleGuidance({
    mode: 'battle',
    canAct: true,
    round: 1,
    spellTargeting: true,
    activeStack: 1,
    battleUnits: [
      { stackId: 1, enemy: false, x: 100, y: 100 },
      { stackId: 2, enemy: true, x: 200, y: 100 },
    ],
    battleCells: [
      { hex: 1, x: 100, y: 100, spellTarget: true },
      { hex: 2, x: 200, y: 100, spellTarget: false },
    ],
  })

  expect(spellState.spellTargets).toHaveLength(1)
  expect(spellState.invalidSpellTargets).toHaveLength(1)
})

it('uses native ally actions when the creature has no casting flag or recognized ability', () => {
  const actor = { stackId: 1, enemy: false, x: 100, y: 100 }
  const wounded = { stackId: 2, enemy: false, x: 150, y: 100 }
  const blessed = { stackId: 3, enemy: false, x: 200, y: 100 }
  const ineligible = { stackId: 4, enemy: false, x: 250, y: 100 }
  const occupied = { stackId: 5, enemy: false, x: 300, y: 100 }
  const enemy = { stackId: 6, enemy: true, x: 350, y: 100 }
  const battle = {
    mode: 'battle',
    canAct: true,
    round: 1,
    activeStack: actor.stackId,
    activeUnit: { controlled: true, key: 'mod:unknown-creature' },
    creatureCanCast: false,
    battleUnits: [actor, wounded, blessed, ineligible, occupied, enemy],
    battleCells: [
      { hex: 1, x: actor.x, y: actor.y, actionLabel: 'Heal' },
      { hex: 2, x: wounded.x, y: wounded.y, actionLabel: 'Heal' },
      { hex: 3, x: blessed.x, y: blessed.y, actionLabel: 'Cast Bless' },
      { hex: 4, x: ineligible.x, y: ineligible.y, actionLabel: '' },
      { hex: 5, x: occupied.x, y: occupied.y, actionLabel: 'Move' },
      { hex: 6, x: enemy.x, y: enemy.y, actionLabel: 'Cast Blind' },
      { hex: 7, x: 400, y: 100, actionLabel: 'Cast Bless' },
    ],
  }

  const inactive = { ...battle, canAct: false }
  const missingActions = { ...battle, battleCells: [] }
  const illegalActions = {
    ...battle,
    activeUnit: { controlled: true, key: 'archangel' },
    battleCells: [{ hex: 1, x: wounded.x, y: wounded.y, actionLabel: '' }],
  }

  expect(battleGuidance(battle).beneficialTargets).toEqual([
    actor,
    wounded,
    blessed,
  ])
  expect(battleGuidance(inactive).beneficialTargets).toEqual([])
  expect(battleGuidance(missingActions).beneficialTargets).toEqual([])
  expect(battleGuidance(illegalActions).beneficialTargets).toEqual([])
})

it('paints active creature, shot/melee/spell markers and selected tile variants with clipping', () => {
  const ctx = makeMockCtx()
  const layout = { dx: 0, dy: 0, x: 0, y: 0, w: 800, h: 555, scale: 1 }

  paintActiveCreature(ctx, { ready: false, actor: null }, layout)
  paintActiveCreature(ctx, { ready: true, actor: { x: -200, y: -200 } }, layout)
  paintActiveCreature(ctx, { ready: true, actor: { x: 200, y: 200 } }, layout)

  expect(ctx.ellipse).toHaveBeenCalledTimes(1)

  paintShotTargets(ctx, [], layout)
  paintShotTargets(
    ctx,
    [
      { x: 999, y: 200 },
      { x: 300, y: 200 },
    ],
    layout,
  )
  paintMeleeTargets(ctx, [], layout)
  paintMeleeTargets(
    ctx,
    [
      { x: 999, y: 200 },
      { x: 300, y: 200 },
    ],
    layout,
  )
  paintSpellTargets(ctx, [], layout)
  paintSpellTargets(
    ctx,
    [
      { x: 999, y: 200, enemy: true },
      { x: 300, y: 200, enemy: true },
      { x: 150, y: 200, enemy: false },
    ],
    layout,
    false,
  )
  paintSpellTargets(ctx, [{ x: 300, y: 200, enemy: true }], layout, true)

  paintSelectedTile(ctx, null, layout, { mode: 'battle' })
  paintSelectedTile(ctx, { x: 100, y: 100 }, layout, { mode: 'map' })

  const state = {
    mode: 'battle',
    canAct: true,
    round: 1,
    activeStack: 1,
    creatureCanCast: true,
    battleUnits: [
      { stackId: 1, enemy: false, x: 100, y: 100 },
      { stackId: 2, enemy: true, x: 200, y: 100, canMeleeAt: true },
      { stackId: 3, enemy: true, x: 300, y: 100, canShootAt: true },
      { stackId: 4, enemy: false, x: 150, y: 200 },
    ],
    battleCells: [],
  }

  paintSelectedTile(ctx, { x: 400, y: 200 }, layout, state, true)
  paintSelectedTile(ctx, { x: 200, y: 100 }, layout, state, false)
  paintSelectedTile(ctx, { x: 150, y: 200 }, layout, state, false)
  paintSelectedTile(
    ctx,
    { x: 150, y: 200 },
    layout,
    {
      ...state,
      spellTargeting: true,
      battleCells: [{ hex: 4, x: 150, y: 200, spellTarget: true }],
    },
    false,
  )

  expect(ctx.setLineDash).toHaveBeenCalled()
  expect(ctx.arc).toHaveBeenCalled()
})

it('guides a battle whose units and cells are not published yet', () => {
  const guidance = battleGuidance({ mode: 'battle', activeStack: 1 })

  expect(guidance).toMatchObject({
    actor: undefined,
    ready: false,
    cells: [],
    invalidSpellTargets: [],
    beneficialTargets: [],
  })

  const ctx = makeMockCtx()
  const layout = { dx: 0, dy: 0, x: 0, y: 0, scale: 1 }

  paintSelectedTile(ctx, { x: 10, y: 10 }, layout, { mode: 'battle' }, true)

  expect(ctx.save).toHaveBeenCalled()
})
