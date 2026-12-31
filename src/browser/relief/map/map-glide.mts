import { hasKind, THING } from './map-space.mjs'
import type { ScreenPoint } from '../contracts/relief.types.mjs'
import type { HeroWalk, MapGlide } from './map-glide.types.mjs'
import type { PlacedThing } from './map-world.types.mjs'

const CATCH_UP_SPEED = 20
const LONGEST_STEP = 160

function shift(
  point: ScreenPoint,
  before: ScreenPoint,
  after: ScreenPoint,
): ScreenPoint {
  const across = point.x + after.x - before.x
  const down = point.y + after.y - before.y

  return { x: across, y: down }
}

export function createMapGlide(): MapGlide {
  const places = new Map<number | string, ScreenPoint>()
  let share = 1

  function advance(elapsed: number): void {
    share = 1 - Math.exp(-elapsed * CATCH_UP_SPEED)
  }

  function follow(name: number | string, target: ScreenPoint): ScreenPoint {
    const before = places.get(name) ?? target
    const across = target.x - before.x
    const down = target.y - before.y
    const isFar = Math.hypot(across, down) > LONGEST_STEP
    const near = { x: before.x + across * share, y: before.y + down * share }
    const next = isFar ? target : near

    places.set(name, next)

    return next
  }

  function move(things: readonly PlacedThing[]): readonly PlacedThing[] {
    const walks = new Map<number, HeroWalk>()

    return things.map((thing) => {
      const { name, kind, foot, flat } = thing

      if (!hasKind(kind, THING.hero)) {
        return thing
      }

      const walk = walks.get(name) ?? { from: foot, shown: follow(name, foot) }

      walks.set(name, walk)

      const shownFoot = shift(foot, walk.from, walk.shown)
      const shownFlat = shift(flat, walk.from, walk.shown)

      return { ...thing, foot: shownFoot, flat: shownFlat }
    })
  }

  function forget(): void {
    places.clear()
  }

  return { advance, follow, move, forget }
}
