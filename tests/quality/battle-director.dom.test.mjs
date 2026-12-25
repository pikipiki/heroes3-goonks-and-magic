import { it, expect, vi } from 'vitest'
import {
  createBattleDirector,
  paintBattleAction,
} from '../../web/battle-director.mjs'

it('tracks battle camera focus across idle, manual, move, melee, ranged, spell and expiry states', () => {
  let now = 100
  const director = createBattleDirector({ clock: () => now })
  const defaultDirector = createBattleDirector()

  expect(defaultDirector.frame({ mode: 'map' }).points).toEqual([])

  expect(director.frame({ mode: 'map' }).focus).toEqual({ x: 400, y: 277 })

  const baseState = {
    mode: 'battle',
    activeStack: 1,
    activeUnit: { name: 'Angel' },
    battleUnits: [
      { stackId: 1, x: 100, y: 100, name: 'Angel', enemy: false },
      { stackId: 2, x: 130, y: 100, name: 'Imp', enemy: true },
      {
        stackId: 3,
        x: 300,
        y: 100,
        name: 'Gog',
        enemy: true,
        canShootAt: true,
      },
    ],
  }

  expect(director.frame(baseState).label).toBe('À jouer · Angel')
  expect(
    director.frame({
      mode: 'battle',
      activeStack: 99,
      focus: { x: 200, y: 200 },
    }).label,
  ).toBe('À jouer · Créature active')

  director.explore({ x: 50, y: 60 })

  expect(director.frame(baseState)).toMatchObject({
    manual: true,
    label: 'Exploration manuelle',
    points: [],
  })

  director.follow()

  const movePreview = director.frame(baseState, { x: 200, y: 200 })

  expect(movePreview.kind).toBe('move')
  expect(movePreview.label).toBe('Destination préparée')

  const meleePreview = director.frame(baseState, { x: 132, y: 100 })

  expect(meleePreview.kind).toBe('attack')
  expect(meleePreview.isRanged).toBe(false)
  expect(meleePreview.label).toBe('Attaque · Imp')

  const rangedPreview = director.frame(baseState, { x: 300, y: 100 })

  expect(rangedPreview.isRanged).toBe(true)
  expect(rangedPreview.label).toBe('Tir · Gog')

  director.confirm(baseState, { x: 200, y: 200 })

  expect(director.frame(baseState).kind).toBe('move')

  now = 6000

  expect(director.frame(baseState).kind).toBeUndefined()

  director.confirm(baseState, { x: 200, y: 200 })

  expect(director.frame({ ...baseState, activeStack: 2 }).kind).toBeUndefined()
})

it('handles native live battle camera spells, moves and ranged actions', () => {
  const director = createBattleDirector({ clock: () => 100 })
  const baseState = {
    mode: 'battle',
    activeStack: 1,
    battleUnits: [
      { stackId: 1, x: 100, y: 100, name: 'Angel', enemy: false },
      { stackId: 2, x: 130, y: 100, name: 'Imp', enemy: true },
      {
        stackId: 3,
        x: 300,
        y: 100,
        name: 'Gog',
        enemy: true,
        canShootAt: true,
      },
    ],
  }
  const spellLive = director.frame({
    ...baseState,
    battleCamera: {
      active: true,
      sequence: 1,
      kind: 'spell',
      label: 'Meteor',
      targets: [
        { stackId: 2, x: 130, y: 100 },
        { stackId: 3, x: 300, y: 100 },
      ],
    },
  })

  expect(spellLive.label).toBe('Meteor · 2 cibles')

  const spellSingle = director.frame(
    {
      ...baseState,
      spellTargeting: true,
      battleCamera: {
        active: false,
        sequence: 2,
        kind: 'move',
        previewPath: [{ x: 100, y: 100 }],
      },
    },
    { x: 220, y: 220 },
  )

  expect(spellSingle.label).toBe('Sort · Cible du sort')

  const nativeMoveNoStack = director.frame({
    mode: 'battle',
    battleCamera: {
      active: false,
      sequence: 3,
      kind: 'move',
      actor: { x: 100, y: 100 },
    },
  })

  expect(nativeMoveNoStack.label).toBe('Déplacement en cours')

  const rangedNoTarget = director.frame({
    mode: 'battle',
    battleCamera: {
      active: true,
      sequence: 4,
      kind: 'attack',
      shot: true,
      actor: { x: 100, y: 100 },
    },
  })

  expect(rangedNoTarget.label).toBe('Tir · Cible')
})

it('paints battle move paths, spell hexes, markers and handles clipped coordinates', () => {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    setLineDash: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    measureText: (txt) => ({ width: txt.length * 6 }),
  }
  const layout = { x: 0, y: 0, dx: 0, dy: 0, w: 400, h: 300, scale: 1 }

  paintBattleAction(ctx, null, layout)

  expect(ctx.save).not.toHaveBeenCalled()

  paintBattleAction(
    ctx,
    {
      kind: 'spell',
      preview: true,
      actor: { x: 50, y: 50 },
      targets: [
        { x: 120, y: 120, enemy: false, cells: [{ x: 120, y: 120 }] },
        { x: 180, y: 120, enemy: true },
        { x: 9999, y: 9999, enemy: true },
      ],
    },
    layout,
  )

  expect(ctx.fillText).toHaveBeenCalled()

  paintBattleAction(
    ctx,
    {
      kind: 'move',
      preview: false,
      actor: { x: 50, y: 50 },
      destination: { x: 150, y: 150 },
      path: [
        { x: 50, y: 50 },
        { x: 100, y: 100 },
        { x: 150, y: 150 },
      ],
    },
    { ...layout, project: (point) => ({ x: point.x, y: point.y }) },
  )

  paintBattleAction(
    ctx,
    {
      kind: 'spell',
      destination: { x: 120, y: 120 },
      targets: [],
    },
    layout,
  )

  paintBattleAction(
    ctx,
    {
      kind: 'attack',
      targets: [{ x: 120, y: 120, enemy: true }],
    },
    layout,
  )
})

it('frames a battle without units around the default centre', () => {
  const director = createBattleDirector({ clock: () => 0 })
  const empty = director.frame({ mode: 'battle' }, { x: 120, y: 90 })

  expect(empty.focus).toEqual({ x: 400, y: 249 })

  const native = director.frame({
    mode: 'battle',
    battleUnits: [],
    battleCamera: { sequence: 1, kind: 'attack', actor: { stackId: 4 } },
  })

  expect(native.focus).toEqual({ x: 400, y: 249 })

  createBattleDirector().confirm({ mode: 'battle' }, { x: 1, y: 1 })
})

it('paints a spell without targets nor destination as an empty action', () => {
  const ctx = { save: vi.fn(), restore: vi.fn(), beginPath: vi.fn() }
  const layout = { x: 0, y: 0, w: 800, h: 555, dx: 0, dy: 0, scale: 1 }

  paintBattleAction(ctx, { kind: 'spell' }, layout)

  expect(ctx.save).toHaveBeenCalledOnce()
  expect(ctx.beginPath).not.toHaveBeenCalled()
  expect(ctx.restore).toHaveBeenCalledOnce()
})
