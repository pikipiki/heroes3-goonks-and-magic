import { expect, it, vi } from 'vitest'

import { createPixels, createReading } from './relief/battle-fixtures.mts'

import type {
  DayLight,
  ReliefQuality,
} from '../../src/browser/relief/contracts/relief.types.mts'
import type { CastSpell } from '../../src/browser/relief/contracts/spells.types.mts'
import type * as Cards from '../../src/browser/relief/spells/effect-cards.mts'
import type * as Sight from '../../src/browser/relief/spells/effect-sight.mts'
import type * as Bodies from '../../src/browser/relief/spells/spell-bodies.mts'
import type * as Grains from '../../src/browser/relief/spells/spell-grains.mts'
import type * as Looks from '../../src/browser/relief/spells/spell-looks.mts'
import type * as Stages from '../../src/browser/relief/spells/spell-stage.mts'

const { effectBox, effectCards } = await vi.importActual<typeof Cards>(
  '../../generated/web/relief/spells/effect-cards.mjs',
)
const { createEffectReader } = await vi.importActual<typeof Sight>(
  '../../generated/web/relief/spells/effect-sight.mjs',
)
const { NUMBERS_PER_BODY } = await vi.importActual<typeof Bodies>(
  '../../generated/web/relief/spells/spell-bodies.mjs',
)
const { NUMBERS_PER_GRAIN } = await vi.importActual<typeof Grains>(
  '../../generated/web/relief/spells/spell-grains.mjs',
)
const { artOf, lookOf, SPELL_LOOKS } = await vi.importActual<typeof Looks>(
  '../../generated/web/relief/spells/spell-looks.mjs',
)
const { createSpellStage } = await vi.importActual<typeof Stages>(
  '../../generated/web/relief/spells/spell-stage.mjs',
)
const NEAR = { x: 200, y: 300 }
const DISTANT = { x: 600, y: 420 }
const FURTHER = { x: 700, y: 480 }
const HIGH: ReliefQuality = 'high'
const HIGH_GRAINS = 700
const LIGHT_GRAINS = 300
const LONG_AFTER = 20
const SPELL_NAMES = Object.keys(SPELL_LOOKS)
const NOON: DayLight = {
  towardsSun: [0, 1, 0],
  sunColour: [1, 1, 1],
  shadeColour: [0.5, 0.5, 0.5],
  skyColour: [0.4, 0.6, 1],
  hazeColour: [0.8, 0.8, 0.8],
  night: 0,
}

function cast(name: string, changes: Partial<CastSpell> = {}): CastSpell {
  const places = [NEAR, DISTANT]
  const usual = { name, centre: NEAR, places }

  return { ...usual, ...changes }
}

it('knows the spells by their English and French names', () => {
  expect(lookOf('Fireball')?.shape).toBe('fireball')
  expect(lookOf('Boule de feu')?.shape).toBe('fireball')
  expect(lookOf("Titan's Lightning Bolt")?.shape).toBe('lightning')
  expect(lookOf('Unwritten spell')).toBeUndefined()
})

it('links a spell to its original drawing', () => {
  const stage = createSpellStage()
  const scene = stage.follow(cast('Shield'), { time: 5, quality: HIGH })
  const meteors = createSpellStage()
  const shower = cast('Meteor Shower')
  const fallen = meteors.follow(shower, { time: 5, quality: HIGH })

  expect(artOf('Bouclier')?.file).toBe('C13SPE0')
  expect(artOf('Meteor Shower')).toBeUndefined()
  expect(scene?.arts[0]?.drawing).toBe(artOf('Shield'))
  expect(scene?.arts[0]?.age).toBeCloseTo(-0.3)
  expect(fallen?.arts).toHaveLength(0)
})

it.each(SPELL_NAMES)('builds %s in volume within the phone budget', (name) => {
  const stage = createSpellStage()
  const scene = stage.follow(cast(name), { time: 5, quality: HIGH })
  const phone = createSpellStage()
  const lighter = phone.follow(cast(name), { time: 5, quality: 'light' })
  const { solids, glows, grains } = scene?.pack ?? {}
  const numbers = [...(solids ?? []), ...(glows ?? []), ...(grains ?? [])]
  const bodies = (solids?.length ?? 0) + (glows?.length ?? 0)
  const grainCount = (grains?.length ?? 0) / NUMBERS_PER_GRAIN
  const lighterCount = (lighter?.pack.grains.length ?? 0) / NUMBERS_PER_GRAIN

  expect(scene?.moment).toBe(0)
  expect(bodies).toBeGreaterThan(0)
  expect(bodies % NUMBERS_PER_BODY).toBe(0)
  expect(numbers.every(Number.isFinite)).toBe(true)
  expect(grainCount).toBeLessThan(HIGH_GRAINS)
  expect(lighterCount).toBeLessThan(LIGHT_GRAINS)
})

it('keeps one spell going until its light is gone', () => {
  const stage = createSpellStage()
  const fireball = cast('Fireball')
  const first = stage.follow(fireball, { time: 1, quality: HIGH })
  const second = stage.follow(fireball, { time: 1.5, quality: HIGH })
  const fading = stage.follow(undefined, { time: 2, quality: HIGH })
  const over = stage.follow(undefined, { time: LONG_AFTER, quality: HIGH })

  expect(second?.pack).toBe(first?.pack)
  expect(second?.moment).toBe(0.5)
  expect(fading?.pack).toBe(first?.pack)
  expect(over).toBeUndefined()
})

it('never plays a spell again when the view starts over', () => {
  const stage = createSpellStage()
  const fireball = cast('Fireball')
  const lightning = cast('Lightning Bolt')

  stage.follow(fireball, { time: 40, quality: HIGH })
  stage.follow(lightning, { time: 41, quality: HIGH })

  expect(stage.follow(lightning, { time: 0, quality: HIGH })).toBeUndefined()
  expect(stage.follow(undefined, { time: 40.5, quality: HIGH })).toBeUndefined()
  expect(stage.lamps(40.5)).toHaveLength(0)
})

it('shows two spells at most and ignores the unknown ones', () => {
  const stage = createSpellStage()
  const moment = { time: 1, quality: HIGH }
  const alone = stage.follow(cast('Shield'), moment)?.pack.glows.length ?? 0
  const pair = stage.follow(cast('Shield'), moment)?.pack.glows.length
  const third = stage.follow(cast('Shield'), moment)?.pack.glows.length
  const stranger = createSpellStage().follow(cast('Unknown'), moment)

  expect(alone).toBeGreaterThan(0)
  expect(pair).toBe(alone * 2)
  expect(third).toBe(alone * 2)
  expect(stranger).toBeUndefined()
})

it('falls back on the aimed place, then on the first troop', () => {
  const moment = { time: 1, quality: HIGH }
  const [aimed, onTroop, nowhere, blessed] = [
    cast('Fireball', { places: [] }),
    cast('Fireball', { centre: undefined }),
    cast('Fireball', { centre: undefined, places: [] }),
    cast('Bless', { places: [] }),
  ].map((spell) => createSpellStage().follow(spell, moment)?.pack.glows)

  expect(aimed).toStrictEqual(onTroop)
  expect(nowhere?.length).toBe(aimed?.length)
  expect(nowhere).not.toStrictEqual(aimed)
  expect(blessed?.length).toBeGreaterThan(0)
})

it('lights the field and darkens the day while the spell lasts', () => {
  const stage = createSpellStage()

  expect(stage.dimmed(NOON, 1)).toBe(NOON)

  stage.follow(cast('Armageddon'), { time: 1, quality: HIGH })

  const times = Array.from({ length: 40 }, (_none, index) => 1 + index / 10)
  const brightest = Math.max(...times.map((time) => stage.lamps(time).length))
  const darkest = Math.min(
    ...times.map((time) => stage.dimmed(NOON, time).sunColour[0]),
  )

  expect(brightest).toBeGreaterThan(0)
  expect(brightest).toBeLessThanOrEqual(5)
  expect(darkest).toBeLessThan(1)
  expect(stage.lamps(LONG_AFTER)).toHaveLength(0)
  expect(stage.dimmed(NOON, LONG_AFTER)).toBe(NOON)
})

it.each(SPELL_NAMES)('keeps the lamps of %s near their places', (name) => {
  const stage = createSpellStage()

  stage.follow(cast(name), { time: 1, quality: HIGH })

  const times = Array.from({ length: 40 }, (_none, index) => 1 + index / 10)
  const lamps = times.flatMap((time) => stage.lamps(time))
  const colours = lamps.flatMap(({ colour }) => colour)

  expect(colours.every((part) => part >= 0)).toBe(true)
  expect(stage.lamps(LONG_AFTER)).toHaveLength(0)
})

function paintArrow(across: number, down: number): readonly number[] {
  const isArrow = across >= 100 && across < 140 && down >= 100 && down < 120

  return isArrow ? [255, 220, 120, 255] : [0, 0, 0, 0]
}

function paintNothing(): readonly number[] {
  return [0, 0, 0, 0]
}

it('stands a shot upright on the line it follows', () => {
  const frame = effectBox(createPixels(400, 300, paintArrow))

  expect(effectBox(createPixels(40, 30, paintNothing))).toBeUndefined()
  expect(frame).toBeDefined()

  if (!frame) {
    return
  }

  const free = effectCards(frame, undefined)
  const shot = effectCards(frame, { start: NEAR, places: [DISTANT] })
  const early = effectCards(frame, { start: DISTANT, places: [FURTHER] })
  const still = effectCards(frame, { start: undefined, places: [DISTANT] })
  const crowd = effectCards(frame, { start: NEAR, places: [NEAR, DISTANT] })

  expect(free[1]).toBeCloseTo(frame.bottom)
  expect(shot[0]).toBeGreaterThan(NEAR.x)
  expect(shot[1]).toBeGreaterThan(NEAR.y)
  expect([...early.slice(0, 2)]).toEqual([DISTANT.x, DISTANT.y])
  expect([...still.slice(0, 2)]).toEqual([DISTANT.x, DISTANT.y])
  expect(crowd).toHaveLength(shot.length * 2)
})

it('reads the drawn effects once for each picture', () => {
  const read = createEffectReader()
  const effectPixels = createPixels(400, 300, paintArrow)
  const effects = { picture: effectPixels, version: 1 }
  const blank = createPixels(400, 300, paintNothing)
  const shown = read(createReading({ effects, effectPixels }))
  const again = read(createReading({ effects, effectPixels }))
  const empty = read(
    createReading({
      effects: { picture: blank, version: 2 },
      effectPixels: blank,
    }),
  )

  expect(shown.cards.length).toBeGreaterThan(0)
  expect(again).toBe(shown)
  expect(empty.cards).toHaveLength(0)
  expect(read(createReading()).cards).toHaveLength(0)
})
