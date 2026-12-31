import { projectPoint } from '../maths/projection.mjs'
import { coversBox } from '../maths/visibility.mjs'
import { hasKind, THING } from './map-space.mjs'
import { heightOver } from './volcanoes.mjs'
import type { ScreenBox } from '../contracts/maths.types.mjs'
import type { CameraFrame } from '../contracts/relief.types.mjs'
import type {
  MapThing,
  MapThings,
  PlacedSprite,
  PlacedThing,
} from './map-world.types.mjs'

export const NUMBERS_PER_THING = 16

const SPRITE_START = 8
const FLAT_START = 12
const BORDER = 1
const FADED = 0.24
const FADE_SPEED = 7

function placeThing(
  { name, left, upper, opacity, kind }: MapThing,
  sprite: PlacedSprite,
): PlacedThing {
  const across = left + sprite.width / 2
  const bottom = upper + sprite.height
  const foot = { x: across, y: bottom }
  const flat = { x: left, y: upper }

  return { name, sprite, foot, flat, opacity, kind }
}

function groupByName(
  things: readonly PlacedThing[],
): ReadonlyMap<number, readonly PlacedThing[]> {
  const groups = new Map<number, PlacedThing[]>()

  for (const thing of things) {
    const group = groups.get(thing.name) ?? []

    group.push(thing)
    groups.set(thing.name, group)
  }

  return groups
}

function shareLowestFoot(
  group: readonly PlacedThing[],
): readonly PlacedThing[] {
  const down = Math.max(...group.map(({ foot }) => foot.y))

  return group.map((thing) => ({
    ...thing,
    foot: { x: thing.foot.x, y: down },
  }))
}

export function arrangeThings(
  things: readonly MapThing[],
  spriteOf: (name: number) => PlacedSprite | undefined,
): MapThings {
  const flat: PlacedThing[] = []
  const upright: PlacedThing[] = []

  for (const thing of things) {
    const sprite = spriteOf(thing.sprite)

    if (sprite && sprite.width > 0) {
      const isFlat = hasKind(thing.kind, THING.flat) || sprite.isLying
      const list = isFlat ? flat : upright

      list.push(placeThing(thing, sprite))
    }
  }

  const groups = [...groupByName(upright).values()]
  const standing = groups.flatMap(shareLowestFoot)

  standing.sort((first, second) => first.foot.y - second.foot.y)

  return { flat, standing }
}

export function thingBox(
  { foot, flat, sprite }: PlacedThing,
  camera: CameraFrame,
): ScreenBox {
  const place = projectPoint([foot.x, 0, foot.y], camera)
  const { distance } = place
  const acrossScale = camera.lens.x / (2 * distance)
  const downScale = camera.lens.y / (2 * distance)
  const left = place.x - (sprite.width / 2) * acrossScale
  const right = left + sprite.width * acrossScale
  const upper = place.y - (foot.y - flat.y) * downScale
  const bottom = upper + sprite.height * downScale

  return { left, right, top: upper, bottom, distance }
}

export function hidingThings(
  standing: readonly PlacedThing[],
  camera: CameraFrame,
): ReadonlySet<number> {
  const heroes = standing.filter(({ kind }) => hasKind(kind, THING.active))
  const heroBoxes = heroes.map((hero) => thingBox(hero, camera))
  const heroNames = new Set(heroes.map(({ name }) => name))
  const hiding = new Set<number>()

  for (const thing of standing) {
    const isHero = heroNames.has(thing.name)
    const shape = thingBox(thing, camera)
    const hides = heroBoxes.some((heroBox) => coversBox(shape, heroBox))

    if (!isHero && hides) {
      hiding.add(thing.name)
    }
  }

  return hiding
}

export function fadeThings(
  standing: readonly PlacedThing[],
  hiding: ReadonlySet<number>,
  previous: ReadonlyMap<number, number>,
  elapsed: number,
): Map<number, number> {
  const share = 1 - Math.exp(-elapsed * FADE_SPEED)
  const next = new Map<number, number>()

  for (const { name } of standing) {
    const before = previous.get(name) ?? 1
    const target = hiding.has(name) ? FADED : 1

    next.set(name, before + (target - before) * share)
  }

  return next
}

function traitOf(thing: PlacedThing): number {
  const { isLying, vent } = thing.sprite

  if (isLying) {
    return 1
  }

  const isCut = vent !== undefined && vent.cutAt > 0

  return isCut ? heightOver(thing, vent.cutAt) : 0
}

export function packThings(
  things: readonly PlacedThing[],
  opacities: ReadonlyMap<number, number>,
): Float32Array {
  const numbers = new Float32Array(things.length * NUMBERS_PER_THING)

  for (const [index, thing] of things.entries()) {
    const { name, sprite, foot, flat, opacity, kind } = thing
    const { area, layer } = sprite
    const start = index * NUMBERS_PER_THING
    const shown = opacity * (opacities.get(name) ?? 1)
    const left = -sprite.width / 2 - BORDER
    const bottom = foot.y - flat.y - sprite.height - BORDER
    const isPath = hasKind(kind, THING.path)

    numbers.set([foot.x, foot.y, shown, layer], start)
    numbers.set([left, bottom, area.w, area.h], start + 2 * 2)
    numbers.set([area.x, area.y, area.w, area.h], start + SPRITE_START)
    numbers.set(
      [flat.x - BORDER, flat.y - BORDER, isPath ? 1 : 0, traitOf(thing)],
      start + FLAT_START,
    )
  }

  return numbers
}
