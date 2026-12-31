import { describe, expect, it } from 'vitest'

import {
  battleCamera,
  fieldSide,
  frameField,
} from '../../generated/web/relief/battle/battle-camera.mjs'
import {
  battleLightAt,
  spellLamps,
} from '../../generated/web/relief/battle/battle-light.mjs'
import { battleShadow } from '../../generated/web/relief/battle/battle-passes.mjs'
import { placeBattle } from '../../generated/web/relief/battle/battle-placement.mjs'
import {
  NUMBERS_PER_TROOP,
  packTroops,
  showTroops,
  troopBox,
} from '../../generated/web/relief/battle/battle-troops.mjs'
import { projectPoint } from '../../generated/web/relief/maths/projection.mjs'
import {
  createPixels,
  DRAGON,
  GOBLIN,
  PIKEMAN,
  WHOLE,
} from './relief/battle-fixtures.mts'

import type { Framing } from '../../src/browser/relief/battle/battle-drawing.types.mts'
import type { ScreenBox } from '../../src/browser/relief/contracts/maths.types.mts'
import type { DayLight } from '../../src/browser/relief/contracts/relief.types.mts'
import type {
  BattlePlacement,
  ShownTroop,
  TroopLook,
} from '../../src/browser/relief/contracts/battle.types.mts'

const STILL = { x: 0, y: 0 }
const PHONE = { width: 390, height: 656 }
const PHONE_ASPECT = PHONE.width / PHONE.height
const CORNERS: readonly (readonly [number, number])[] = [
  [40, 90],
  [40, 540],
  [745, 90],
  [745, 540],
]

const lightAt: (hour: number) => DayLight = battleLightAt

function paintFire(across: number, down: number): readonly number[] {
  const isBurning = across < 60 && down < 60

  return isBurning ? [255, 120, 10, 255] : [0, 0, 0, 0]
}

function cameraFor(
  aspect = PHONE_ASPECT,
  lean = STILL,
  sight = WHOLE,
  isWide = false,
  isSiege = false,
) {
  return battleCamera({ aspect, lean, sight, isWide, isSiege })
}

describe('the battle camera', () => {
  it.each([0.45, PHONE_ASPECT, 0.75, 1.1])(
    'keeps the whole field on the screen, shape %s',
    (aspect) => {
      const camera = cameraFor(aspect)

      for (const [along, away] of CORNERS) {
        const { x: across, y: down } = projectPoint([along, 0, away], camera)

        expect(across).toBeGreaterThan(0)
        expect(across).toBeLessThan(1)
        expect(down).toBeGreaterThan(0)
        expect(down).toBeLessThan(1)
      }
    },
  )

  it.each([1.2, 1.44, 2.2])(
    'keeps the whole field on a phone held sideways, shape %s',
    (aspect) => {
      const camera = cameraFor(aspect, STILL, WHOLE, true)
      const places = CORNERS.map(([along, away]) =>
        projectPoint([along, 0, away], camera),
      )
      const [farLeft, nearLeft, farRight] = places

      for (const { x: across, y: down } of places) {
        expect(across).toBeGreaterThan(0)
        expect(across).toBeLessThan(1)
        expect(down).toBeGreaterThan(0)
        expect(down).toBeLessThan(1)
      }

      expect(farRight?.x).toBeGreaterThan(farLeft?.x ?? 1)
      expect(nearLeft?.y).toBeGreaterThan(farLeft?.y ?? 1)
    },
  )

  it('leans half as much on a phone held sideways', () => {
    const lean = { x: 1, y: 0 }

    function shiftOf(isWide: boolean): number {
      const still = cameraFor(1, STILL, WHOLE, isWide)
      const leaning = cameraFor(1, lean, WHOLE, isWide)

      return Math.hypot(
        ...leaning.place.map((part, axis) => part - (still.place[axis] ?? 0)),
      )
    }

    expect(shiftOf(true)).toBeCloseTo(shiftOf(false) / 2)
  })

  it('looks from higher above on a tall screen', () => {
    const side = fieldSide(false, false)
    const tall: Framing = frameField(0.5, side)
    const broad: Framing = frameField(0.8, side)

    expect(tall.pitch).toBeGreaterThan(broad.pitch)
  })

  it('leans with the phone, within a limit', () => {
    const still = cameraFor()
    const leaning = cameraFor(PHONE_ASPECT, { x: 1, y: 0 })
    const limit = cameraFor(PHONE_ASPECT, { x: 1.2, y: 0 })
    const beyond = cameraFor(PHONE_ASPECT, { x: 9, y: 0 })

    expect(leaning.place).not.toEqual(still.place)
    expect(beyond.place).toEqual(limit.place)
  })

  it('brings the field closer', () => {
    const sight = { ...WHOLE, x: 500, y: 200, scale: 2 }
    const near = cameraFor(PHONE_ASPECT, STILL, sight)
    const distant = cameraFor()
    const nearCentre = projectPoint([500, 0, 200], near)
    const farCentre = projectPoint([WHOLE.x, 0, WHOLE.y], distant)

    expect(nearCentre.distance).toBeLessThan(farCentre.distance)
    expect(nearCentre.x).toBeCloseTo(farCentre.x)
  })

  it('turns around the field and tilts within limits', () => {
    const behind = cameraFor(PHONE_ASPECT, STILL, { ...WHOLE, turn: 180 })
    const lowest = cameraFor(PHONE_ASPECT, STILL, { ...WHOLE, tilt: -900 })
    const lower = cameraFor(PHONE_ASPECT, STILL, { ...WHOLE, tilt: -999 })
    const [front = 0] = cameraFor().right
    const [back = 0] = behind.right

    expect(Math.sign(front)).toBe(-Math.sign(back))
    expect(lowest.place).toEqual(lower.place)
    expect(lowest.place[1]).toBeGreaterThan(0)
  })
})

describe('the place of each troop', () => {
  it('finds again the cell under the finger', () => {
    const { project, unproject }: BattlePlacement = placeBattle(
      cameraFor(),
      [],
      PHONE,
    )

    for (const [along, away] of CORNERS) {
      const found = unproject(project({ x: along, y: away }))

      expect(found.x).toBeCloseTo(along)
      expect(found.y).toBeCloseTo(away)
    }
  })

  it('finds no cell in the sky', () => {
    const { unproject }: BattlePlacement = placeBattle(cameraFor(), [], PHONE)
    const { x: along } = unproject({ x: 195, y: -3000 })

    expect(along).toBeLessThan(0)
  })

  it('gives the nearest troop last', () => {
    const troops = [PIKEMAN, GOBLIN, DRAGON]
    const { areas }: BattlePlacement = placeBattle(cameraFor(), troops, PHONE)
    const [dragon] = areas

    expect(areas.map(({ name }) => name)).toEqual(['3', '2', '1'])
    expect(dragon?.right).toBeGreaterThan(dragon?.left ?? Infinity)
    expect(dragon?.bottom).toBeGreaterThan(dragon?.top ?? Infinity)
  })

  it('makes what hides the active troop transparent', () => {
    const opacities = new Map<string, number>()
    const camera = cameraFor()
    const troops = [PIKEMAN, GOBLIN, DRAGON]
    const shown: readonly ShownTroop[] = showTroops(
      troops,
      ['2'],
      camera,
      opacities,
      10,
    )
    const levels = shown.map(({ troop, opacity }) => [troop.name, opacity])

    expect(levels).toEqual([
      ['3', 1],
      ['2', 1],
      ['1', expect.closeTo(0.22)],
    ])

    showTroops(troops, [], camera, opacities, 10)

    expect(opacities.get('1')).toBeCloseTo(1)
  })
})

describe('the drawing of each troop', () => {
  it('packs a troop on its feet', () => {
    const packed = packTroops([{ troop: PIKEMAN, opacity: 0.5 }], cameraFor())
    const [along, height, away, opacity, left, bottom, width] = packed

    expect(packed).toHaveLength(NUMBERS_PER_TROOP)
    expect([along, height, away, opacity]).toEqual([102, 0, 300, 0.5])
    expect(left).toBeLessThan(0)
    expect(bottom).toBeLessThan(0)
    expect(width).toBeGreaterThan(76)
    expect([...packed.slice(12)]).toEqual([0, 0, 0, 0])
  })

  it('turns the drawings with the camera, and the troop that looks back', () => {
    const behind = cameraFor(PHONE_ASPECT, STILL, { ...WHOLE, turn: 180 })
    const look: TroopLook = {
      opacity: 0.5,
      outline: [1, 0, 0],
      strength: 0.75,
      isTurned: true,
    }
    const troop = { ...PIKEMAN, look }
    const turned = packTroops([{ troop, opacity: 1 }], cameraFor())
    const mirrored = packTroops([{ troop: PIKEMAN, opacity: 1 }], behind)
    const both = packTroops([{ troop, opacity: 1 }], behind)
    const shown = showTroops([troop], ['1'], cameraFor(), new Map(), 1000)

    expect(turned[6]).toBeLessThan(0)
    expect(mirrored[6]).toBeLessThan(0)
    expect(both[6]).toBeGreaterThan(0)
    expect([...turned.slice(12)]).toEqual([1, 0, 0, 0.75])
    expect(shown[0]?.opacity).toBe(0.5)

    const front: ScreenBox = troopBox(PIKEMAN, cameraFor())
    const back: ScreenBox = troopBox(PIKEMAN, behind)

    expect(front.right).toBeGreaterThan(front.left)
    expect(back.right).toBeGreaterThan(back.left)
  })

  it('packs an obstacle with its own picture', () => {
    const whole = { ...GOBLIN, cut: { w: 30, h: 50, isRagged: false } }
    const ragged = { ...GOBLIN, cut: { w: 30, h: 50, isRagged: true } }
    const shown = [
      { troop: whole, opacity: 1 },
      { troop: ragged, opacity: 0.5 },
    ]
    const behind = cameraFor(PHONE_ASPECT, STILL, { ...WHOLE, turn: 180 })
    const packed: Float32Array = packTroops(shown, cameraFor())
    const mirrored: Float32Array = packTroops(shown, behind)

    expect([...packed]).toEqual([
      ...[146, 1, 300, 1, -20, -6, 40, 76, 128, 0, 30, 50, 0, 0, 0, 0],
      ...[146, 2, 300, 0.5, -20, -6, 40, 76, 128, 0, 30, 50, 0, 0, 0, 0],
    ])
    expect([...mirrored.slice(4, 8)]).toEqual([20, -6, -40, 76])
  })
})

describe('the light of the battle', () => {
  it('keeps the troops readable at night', () => {
    const night = lightAt(1)
    const noon = lightAt(0.3)
    const nightShade: readonly number[] = night.shadeColour
    const nightShadow: readonly number[] = battleShadow(night)
    const noonShadow: readonly number[] = battleShadow(noon)

    expect(nightShade[2]).toBeGreaterThan(0.1)
    expect(nightShadow[2]).toBeLessThan(noonShadow[2] ?? 0)
  })

  it('lights the field around a spell', () => {
    const fire = createPixels(400, 300, paintFire)
    const [lamp, ...others] = spellLamps(fire)
    const [redPart = 0, green = 0, blue = 0] = lamp?.colour ?? []

    expect(others).toHaveLength(0)
    expect(lamp?.place[0]).toBeLessThan(120)
    expect(redPart).toBeGreaterThan(green)
    expect(green).toBeGreaterThan(blue)
  })

  it('stays unlit without a spell', () => {
    const calm = createPixels(400, 300, () => [0, 0, 0, 0])

    expect(spellLamps(undefined)).toEqual([])
    expect(spellLamps(calm)).toEqual([])
  })
})
