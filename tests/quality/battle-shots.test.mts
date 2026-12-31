import { describe, expect, it } from 'vitest'

import {
  fieldShot,
  OPEN_FIELD,
  shotFor,
  SIEGE_FIELD,
} from '../../generated/web/battle-shots.mjs'

import type { PreparedAction } from '../../src/browser/battle-action-paint.mts'
import type { BattleAim } from '../../src/browser/battle-aim.types.mts'
import type { BattlePoint } from '../../src/browser/battle-state.mts'
import type {
  BattleShot,
  ShotScene,
} from '../../src/browser/battle-shots.types.mts'

const chooseShot: (scene: ShotScene) => BattleShot = shotFor
const PLACES = new Map<number, BattlePoint>([
  [4, { x: 116, y: 230 }],
  [7, { x: 616, y: 230 }],
])
const TARGET = { stackId: 7, x: 616, y: 230 }
const ACTOR = { stackId: 4, x: 116, y: 230 }

const DUEL: BattleAim = {
  kind: 'shot',
  actor: ACTOR,
  target: TARGET,
  targetHex: 7,
  sides: [],
  rank: 0,
}

function placeOf(stack: number | undefined): BattlePoint | undefined {
  return stack === undefined ? undefined : PLACES.get(stack)
}

function sceneOf(changes: Partial<ShotScene> = {}): ShotScene {
  return {
    state: { activeStack: 4, canAct: true },
    duel: undefined,
    action: undefined,
    isSiege: false,
    turn: 0,
    placeOf,
    ...changes,
  }
}

function shotOf(changes: Partial<ShotScene>): BattleShot {
  return chooseShot(sceneOf(changes))
}

function duelOf(kind: BattleAim['kind']): BattleAim {
  return { ...DUEL, kind }
}

describe('the camera between two actions', () => {
  it('looks down on the field while the player chooses', () => {
    expect(shotOf({})).toMatchObject({ width: 520, facing: 72, pitch: 41 })
    expect(shotOf({}).x).toBeCloseTo(347)
    expect(shotOf({}).y).toBeCloseTo(318)
  })

  it('steps back from the walls of a siege', () => {
    const shot = shotOf({ isSiege: true })

    expect(shot).toMatchObject({ width: 600, facing: 74, pitch: 40 })
    expect(fieldShot(true)).toBe(SIEGE_FIELD)
  })

  it('stays low while the player waits', () => {
    const shot = shotOf({ state: { activeStack: 4 } })

    expect(shot).toMatchObject({ width: 535, pitch: 25 })
    expect(shot.x).toBeCloseTo(326)
    expect(shot.y).toBeCloseTo(300)
  })

  it('shows the field without an active troop', () => {
    expect(shotOf({ state: { canAct: true } })).toEqual(OPEN_FIELD)
  })

  it('shows the place of the troops, then every target of a spell', () => {
    const tactics = shotOf({ state: { tacticsMode: true } })
    const spell = shotOf({ state: { spellTargeting: true } })

    expect(tactics).toMatchObject({ x: 254, y: 326, width: 500, pitch: 38 })
    expect(spell).toMatchObject({ width: 610, pitch: 44 })
  })
})

describe('the camera on an aimed enemy', () => {
  it('comes close before a strike, less before a shot', () => {
    const strike = shotOf({ duel: duelOf('strike') })
    const shot = shotOf({ duel: duelOf('shot') })

    expect(strike).toMatchObject({ x: 608, y: 230, width: 285, pitch: 47 })
    expect(shot).toMatchObject({ x: 596, y: 230, width: 400, pitch: 42 })
  })
})

describe('the camera during an action', () => {
  function actionShot(
    action: PreparedAction,
    changes: Partial<ShotScene> = {},
  ): BattleShot {
    return shotOf({ action, ...changes })
  }

  it('follows the troop that walks', () => {
    const walk = { kind: 'move', actor: { ...ACTOR, x: 0, y: 0 } }

    expect(actionShot(walk)).toEqual({ ...OPEN_FIELD, x: 116, y: 230 })
  })

  it('shows both fighters from the side', () => {
    const strike = { kind: 'attack', actor: ACTOR, targets: [TARGET] }
    const near = { ...strike, actor: { x: 572, y: 230 } }

    expect(actionShot(strike)).toEqual({
      x: 366,
      y: 230,
      width: 665,
      facing: 18,
      pitch: 13,
    })
    expect(actionShot(near).width).toBe(300)
    expect(actionShot(strike, { isSiege: true }).pitch).toBe(27)
  })

  it.each([
    [90, 90],
    [-200, 20],
    [40, 122],
  ])(
    'keeps the fighters across the screen after a turn of %s',
    (turn, facing) => {
      const strike = { kind: 'attack', actor: ACTOR, targets: [TARGET] }

      expect(actionShot(strike, { turn }).facing).toBeCloseTo(facing)
    },
  )

  it('shows the way of an arrow', () => {
    const arrow = {
      kind: 'attack',
      actor: ACTOR,
      targets: [TARGET],
      isRanged: true,
    }

    expect(actionShot(arrow)).toMatchObject({
      x: 326,
      width: 470,
      facing: 66,
      pitch: 18,
    })
  })

  it('shows the middle of a spell', () => {
    const spell = { kind: 'spell', targets: [TARGET, ACTOR] }
    const place = { kind: 'spell', destination: { x: 300, y: 200 } }

    expect(actionShot(spell)).toMatchObject({ x: 366, width: 380, pitch: 17 })
    expect(actionShot(place)).toMatchObject({ x: 300, y: 200, width: 380 })
    expect(actionShot({ kind: 'spell' })).toEqual(OPEN_FIELD)
  })

  it('shows the field when nobody is named', () => {
    expect(actionShot({ kind: 'move' })).toEqual(OPEN_FIELD)
  })
})
