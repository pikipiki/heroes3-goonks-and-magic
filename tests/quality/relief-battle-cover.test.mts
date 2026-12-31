import { describe, expect, it, vi } from 'vitest'

import {
  DRAGON,
  GOBLIN,
  PIKEMAN,
  SCREEN,
  WHOLE,
} from './relief/battle-fixtures.mts'

import type * as Cameras from '../../src/browser/relief/battle/battle-camera.mts'
import type * as Places from '../../src/browser/relief/battle/battle-placement.mts'
import type * as Troops from '../../src/browser/relief/battle/battle-troops.mts'
import type {
  ShownTroop,
  TroopLook,
} from '../../src/browser/relief/contracts/battle.types.mts'

const { battleCamera } = await vi.importActual<typeof Cameras>(
  '../../generated/web/relief/battle/battle-camera.mjs',
)
const { placeBattle } = await vi.importActual<typeof Places>(
  '../../generated/web/relief/battle/battle-placement.mjs',
)
const { packTroops, showTroops } = await vi.importActual<typeof Troops>(
  '../../generated/web/relief/battle/battle-troops.mjs',
)
const PHONE = { width: 390, height: 656 }
const PLAIN_LOOK: TroopLook = {
  opacity: 1,
  outline: [1, 0, 0],
  strength: 0,
  isTurned: false,
}
const FREELY = { kept: [], isFilmed: false }

function cameraFor(turn = 0) {
  const still = { x: 0, y: 0 }

  return battleCamera({
    screen: SCREEN,
    lean: still,
    sight: { ...WHOLE, turn },
    isSiege: false,
  })
}

describe('a troop in front of the active one', () => {
  it('leaves only the outline of what hides the active troop', () => {
    const opacities = new Map<string, number>()
    const camera = cameraFor()
    const troops = [PIKEMAN, GOBLIN, DRAGON]
    const shown: readonly ShownTroop[] = showTroops(
      troops,
      { kept: ['2'], isFilmed: false },
      camera,
      opacities,
      10,
    )
    const levels = shown.map(({ troop, opacity }) => [troop.name, opacity])

    expect(levels).toEqual([
      ['3', 1],
      ['2', 1],
      ['1', expect.closeTo(0)],
    ])
    expect(shown[2]?.troop.look?.strength).toBeCloseTo(0.5)

    showTroops(troops, FREELY, camera, opacities, 10)

    expect(opacities.get('1')).toBeCloseTo(1)
  })

  it('takes away all that hides a fight, counter included', () => {
    const camera = cameraFor()
    const troops = [PIKEMAN, GOBLIN, DRAGON]
    const filmed = { kept: ['2'], isFilmed: true }
    const shown = showTroops(troops, filmed, camera, new Map(), 10)
    const placement = placeBattle(camera, { troops, ...filmed }, PHONE)
    const choosing = placeBattle(
      camera,
      { troops, ...filmed, isFilmed: false },
      PHONE,
    )

    expect(shown[2]?.opacity).toBeCloseTo(0)
    expect(shown[2]?.troop).toBe(PIKEMAN)
    expect(placement.areas.map(({ isHidden }) => isHidden)).toEqual([
      false,
      false,
      true,
    ])
    expect(choosing.areas.some(({ isHidden }) => isHidden)).toBe(false)
  })

  it('keeps the opacity the player asked for a troop in full view', () => {
    const look = { ...PLAIN_LOOK, opacity: 0.5 }
    const troop = { ...PIKEMAN, look }
    const shown = showTroops([troop], FREELY, cameraFor(), new Map(), 1000)

    expect(shown[0]?.opacity).toBe(0.5)
  })
})

describe('the fine details of a creature', () => {
  it('finds each point that the engine enlarged in its picture', () => {
    const packed = packTroops([{ troop: PIKEMAN, opacity: 1 }], cameraFor())
    const [left, upper, across, down] = packed.slice(16)

    expect([left, upper]).toEqual([35, 9])
    expect(across).toBeCloseTo(57 / 40)
    expect(down).toBeCloseTo(110 / 76)
  })

  it('reads the picture of a huge creature as it is', () => {
    const area = { x: -80, y: -100, w: 160, h: 104 }
    const troop = { ...PIKEMAN, area }
    const packed = packTroops([{ troop, opacity: 1 }], cameraFor())

    expect([...packed.slice(16)]).toEqual([0, 0, 1, 1])
  })

  it('packs an obstacle with its own picture', () => {
    const whole = { ...GOBLIN, cut: { w: 30, h: 50, isRagged: false } }
    const ragged = { ...GOBLIN, cut: { w: 30, h: 50, isRagged: true } }
    const shown = [
      { troop: whole, opacity: 1 },
      { troop: ragged, opacity: 0.5 },
    ]
    const behind = cameraFor(180)
    const grain = [128, 0, 1, 1]
    const packed = packTroops(shown, cameraFor())
    const mirrored = packTroops(shown, behind)

    expect([...packed]).toEqual([
      ...[
        146,
        1,
        300,
        1,
        -20,
        -6,
        40,
        76,
        128,
        0,
        30,
        50,
        0,
        0,
        0,
        0,
        ...grain,
      ],
      ...[
        146,
        2,
        300,
        0.5,
        -20,
        -6,
        40,
        76,
        128,
        0,
        30,
        50,
        0,
        0,
        0,
        0,
        ...grain,
      ],
    ])
    expect([...mirrored.slice(4, 8)]).toEqual([20, -6, -40, 76])
  })
})
