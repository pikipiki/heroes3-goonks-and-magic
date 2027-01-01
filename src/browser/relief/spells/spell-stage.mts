import { FIELD_CENTRE } from '../battle/battle-space.mjs'
import { createChance } from '../nature/seeded-chance.mjs'
import { spellBodies } from './spell-bodies.mjs'
import { grainCount, spellGrains } from './spell-grains.mjs'
import { dimLight, lampsAt } from './spell-lights.mjs'
import { artOf, lookOf } from './spell-looks.mjs'
import { SPELL_SHAPES } from './spell-shapes.mjs'
import type { BattleReading } from '../contracts/battle.types.mjs'
import type {
  DayLight,
  Lamp,
  ReliefQuality,
  ScreenPoint,
  Vector,
} from '../contracts/relief.types.mjs'
import type { CastSpell } from '../contracts/spells.types.mjs'
import type { StagedArt } from './art/spell-art.types.mjs'
import type {
  SpellMoment,
  SpellPack,
  SpellScene,
  SpellShape,
  SpellStage,
  StagedSpell,
} from './spells.types.mjs'

const SEED = 4177
const LONGEST = 3.8
const STAGED_LIMIT = 2
const GRAIN_BUDGETS: Readonly<Record<ReliefQuality, number>> = {
  high: 640,
  light: 240,
}

function groundPlace({ x: across, y: away }: ScreenPoint): Vector {
  return [across, 0, away]
}

function placesOf(
  { reach }: SpellShape,
  { centre, places }: CastSpell,
): readonly Vector[] {
  if (reach === 'field') {
    return [groundPlace(FIELD_CENTRE)]
  }

  const middle = centre ?? places[0] ?? FIELD_CENTRE
  const areTroops = reach === 'troops' && places.length > 0

  return areTroops ? places.map(groundPlace) : [groundPlace(middle)]
}

function numbersOf(numbers: readonly number[]): Float32Array {
  return new Float32Array(numbers)
}

function packSpells(
  staged: readonly StagedSpell[],
  epoch: number,
  quality: ReliefQuality,
): SpellPack {
  const chance = createChance(SEED)
  const timed = staged.map((spell) => {
    const struck = spell.struck - epoch

    return { ...spell, struck }
  })
  const wanted = timed.reduce((total, spell) => total + grainCount(spell), 0)
  const share = Math.min(1, GRAIN_BUDGETS[quality] / Math.max(1, wanted))
  const bodies = timed.flatMap((spell) => spellBodies(spell, true, chance))
  const halos = timed.flatMap((spell) => spellBodies(spell, false, chance))
  const motes = timed.flatMap((spell) => spellGrains(spell, share, chance))
  const solids = numbersOf(bodies)
  const glows = numbersOf(halos)
  const grains = numbersOf(motes)

  return { solids, glows, grains }
}

function shownArts(
  staged: readonly StagedSpell[],
  time: number,
): readonly StagedArt[] {
  return staged.flatMap(({ drawing, places, struck }) =>
    drawing ? [{ drawing, places, age: time - struck }] : [],
  )
}

export function createSpellStage(): SpellStage {
  let staged: readonly StagedSpell[] = []
  let known: CastSpell | undefined
  let pack: SpellPack | undefined
  let epoch = 0
  let shownAt = 0

  function enter(cast: CastSpell, { time, quality }: SpellMoment): void {
    const look = lookOf(cast.name)

    if (!look) {
      return
    }

    const shape = SPELL_SHAPES[look.shape]
    const places = placesOf(shape, cast)
    const struck = time + shape.lead
    const drawing = artOf(cast.name)
    const spell = { shape, colour: look.colour, struck, places, drawing }

    staged = [...staged, spell].slice(-STAGED_LIMIT)
    epoch = time
    pack = packSpells(staged, epoch, quality)
  }

  function follow(
    cast: BattleReading['spell'],
    moment: SpellMoment,
  ): SpellScene | undefined {
    const { time } = moment

    if (time < shownAt) {
      staged = []
    }

    shownAt = time

    if (cast && cast !== known) {
      enter(cast, moment)
    }

    known = cast
    staged = staged.filter(({ struck }) => time - struck < LONGEST)

    if (staged.length === 0) {
      pack = undefined
    }

    const passed = time - epoch

    return pack && { pack, moment: passed, arts: shownArts(staged, time) }
  }

  function lamps(time: number): readonly Lamp[] {
    return lampsAt(staged, time)
  }

  function dimmed(light: DayLight, time: number): DayLight {
    return dimLight(light, staged, time)
  }

  return { follow, lamps, dimmed }
}
