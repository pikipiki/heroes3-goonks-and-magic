import { describe, expect, it } from 'vitest'

import { battleCamera } from '../../generated/web/relief/battle/battle-camera.mjs'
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
  SCREEN,
  WHOLE,
} from './relief/battle-fixtures.mts'

import type { ScreenBox } from '../../src/browser/relief/contracts/maths.types.mts'
import type {
  DayLight,
  Vector,
} from '../../src/browser/relief/contracts/relief.types.mts'
import type {
  BattlePlacement,
  BattleScreen,
  ShownTroop,
  TroopLook,
} from '../../src/browser/relief/contracts/battle.types.mts'

const STILL = { x: 0, y: 0 }
const PHONE = { width: 390, height: 656 }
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

type SeenCamera = ReturnType<typeof battleCamera>

const TANGENT = Math.tan((27 * Math.PI) / 180)

const SIDEWAYS: BattleScreen = {
  width: 561,
  height: 390,
  windowWidth: 844,
  windowHeight: 390,
}

function cameraFor(
  sight = WHOLE,
  lean = STILL,
  screen = SCREEN,
  isSiege = false,
) {
  return battleCamera({ screen, lean, sight, isSiege })
}

function breadthOf(camera: SeenCamera, { x: along, y: away } = WHOLE): number {
  const [across = 0, , distant = 0] = camera.right
  const start = projectPoint([along, 26, away], camera)
  const finish = projectPoint([along + across, 26, away + distant], camera)

  return 1 / (finish.x - start.x)
}

function yawOf({ right: [across = 0, , away = 0] }: SeenCamera): number {
  return (Math.atan2(away, across) * 180) / Math.PI
}

function pitchOf({ upward: [, rise = 0] }: SeenCamera): number {
  return (Math.acos(rise) * 180) / Math.PI
}

function movedBy(camera: SeenCamera, still: SeenCamera): number {
  const steps = camera.place.map(
    (part, axis) => part - (still.place[axis] ?? 0),
  )

  return Math.hypot(...steps)
}

describe('the battle camera', () => {
  it('sees what its shot asks for on a tall screen', () => {
    const camera = cameraFor()

    expect(breadthOf(camera)).toBeCloseTo(WHOLE.width)
    expect(yawOf(camera)).toBeCloseTo(WHOLE.facing)
    expect(pitchOf(camera)).toBeCloseTo(WHOLE.pitch)
  })

  it('opens as wide as the window around the scene', () => {
    const { lens } = cameraFor()
    const { height, windowHeight } = SCREEN

    expect(lens.y).toBeCloseTo(windowHeight / (height * TANGENT))
  })

  it.each([
    { isSiege: false, breadth: 1.75 },
    { isSiege: true, breadth: 1.5 },
  ])(
    'sees more of the field from its side on a phone held sideways, $isSiege',
    ({ isSiege, breadth }) => {
      const camera = cameraFor(WHOLE, STILL, SIDEWAYS, isSiege)

      expect(breadthOf(camera)).toBeCloseTo(WHOLE.width * breadth)
      expect(yawOf(camera)).toBeCloseTo(WHOLE.facing * 0.45)
    },
  )

  it('leans half as much on a phone held sideways', () => {
    const lean = { x: 1, y: 0 }
    const tall = movedBy(cameraFor(WHOLE, lean), cameraFor())
    const wide = movedBy(
      cameraFor(WHOLE, lean, SIDEWAYS),
      cameraFor(WHOLE, STILL, SIDEWAYS),
    )

    expect(wide / (WHOLE.width * 1.75)).toBeCloseTo(tall / WHOLE.width / 2)
  })

  it('leans with the phone, within a limit', () => {
    const leaning = cameraFor(WHOLE, { x: 1, y: 0 })
    const limit = cameraFor(WHOLE, { x: 1.2, y: 0 })
    const beyond = cameraFor(WHOLE, { x: 9, y: 0 })

    expect(leaning.place).not.toEqual(cameraFor().place)
    expect(beyond.place).toEqual(limit.place)
  })

  it('turns around the field and tilts within limits', () => {
    const turned = cameraFor({ ...WHOLE, turn: 30 })
    const lowest = cameraFor({ ...WHOLE, tilt: -900 })
    const highest = cameraFor({ ...WHOLE, tilt: 900 })

    expect(yawOf(turned)).toBeCloseTo(102)
    expect(pitchOf(lowest)).toBeCloseTo(12)
    expect(pitchOf(highest)).toBeCloseTo(74)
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

  it('draws the marks at a readable size, near or far', () => {
    const near = placeBattle(cameraFor({ ...WHOLE, width: 90 }), [], PHONE)
    const middle = placeBattle(cameraFor({ ...WHOLE, width: 520 }), [], PHONE)
    const distant = placeBattle(cameraFor({ ...WHOLE, width: 4000 }), [], PHONE)

    expect(near.scale).toBe(1.25)
    expect(middle.scale).toBeGreaterThan(0.55)
    expect(middle.scale).toBeLessThan(1.25)
    expect(distant.scale).toBe(0.55)
  })

  it('gives a size to the marks when the screen shows the sky', () => {
    const { upward, ...level } = cameraFor({ ...WHOLE, pitch: 12 })
    const forward: Vector = [0, 0.1, -1]
    const placement = placeBattle({ ...level, upward, forward }, [], PHONE)

    expect(placement.scale).toBeGreaterThanOrEqual(0.55)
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
    const behind = cameraFor({ ...WHOLE, turn: 180 })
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
    const behind = cameraFor({ ...WHOLE, turn: 180 })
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
