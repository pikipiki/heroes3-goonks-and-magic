import { createSightMotion } from './battle-sight-motion.mjs'
import type {
  BattleSightView,
  SightMotion,
  SightRules,
} from './battle-relief.types.mjs'
import type { BattlePoint } from './battle-state.mjs'
import type { BattlePlacement } from './relief/contracts/battle.types.mjs'

const FINGERS = 2
const NARROWEST_SPREAD = 24
const SLOP = 9

function readClock(): number {
  return performance.now()
}

function middleOf(points: readonly BattlePoint[]): BattlePoint {
  const [first = { x: 0, y: 0 }, last = first] = points
  const across = (first.x + last.x) / 2
  const down = (first.y + last.y) / 2

  return { x: across, y: down }
}

function spreadOf(points: readonly BattlePoint[]): number {
  const [first = { x: 0, y: 0 }, last = first] = points
  const spread = Math.hypot(first.x - last.x, first.y - last.y)

  return Math.max(NARROWEST_SPREAD, spread)
}

export function scenePlace(
  event: Pick<PointerEvent, 'clientX' | 'clientY'>,
  scene: HTMLElement,
): BattlePoint {
  const { left, top: upper } = scene.getBoundingClientRect()
  const across = event.clientX - left
  const down = event.clientY - upper

  return { x: across, y: down }
}

function isOnTarget(
  { x: across, y: down }: BattlePoint,
  { guide }: SightRules,
  placement: BattlePlacement | undefined,
): boolean {
  const area = placement?.areas.find(({ name }) => name === guide?.target)

  if (!area) {
    return false
  }

  const isAcross = across > area.left && across < area.right

  return isAcross && down > area.top && down < area.bottom
}

function pinchField(
  motion: SightMotion,
  { unproject }: BattlePlacement,
  before: readonly BattlePoint[],
  after: readonly BattlePoint[],
): void {
  const start = unproject(middleOf(before))
  const finish = unproject(middleOf(after))

  motion.pinch(start, finish, spreadOf(after) / spreadOf(before))
}

export function createBattleSight(clock = readClock): BattleSightView {
  const motion = createSightMotion(clock)
  const fingers = new Map<number, BattlePoint>()
  let followed: HTMLElement | undefined
  let placement: BattlePlacement | undefined
  let rules: SightRules = { limits: undefined, guide: undefined }
  let isGuiding = false
  let travelled = 0

  function press(event: PointerEvent, scene: HTMLElement): void {
    if (fingers.size < FINGERS) {
      const place = scenePlace(event, scene)

      travelled = 0
      isGuiding = isOnTarget(place, rules, placement)
      fingers.set(event.pointerId, place)
    }
  }

  function drag(from: BattlePoint, place: BattlePoint): void {
    const across = place.x - from.x
    const down = place.y - from.y

    travelled += Math.hypot(across, down)

    if (travelled <= SLOP) {
      return
    }

    if (isGuiding && placement) {
      rules.guide?.lead(placement.unproject(place))
    } else {
      motion.rotate({ x: across, y: down }, rules.limits)
    }
  }

  function move(event: PointerEvent, scene: HTMLElement): void {
    const from = fingers.get(event.pointerId)

    if (!from) {
      if (event.buttons > 0) {
        press(event, scene)
      }

      return
    }

    const before = [...fingers.values()]
    const place = scenePlace(event, scene)

    fingers.set(event.pointerId, place)

    if (fingers.size < FINGERS) {
      drag(from, place)
    } else if (placement) {
      pinchField(motion, placement, before, [...fingers.values()])
    }
  }

  function lift({ pointerId: finger }: PointerEvent): void {
    fingers.delete(finger)
  }

  function follow(scene: HTMLElement, next: SightRules): void {
    rules = next

    if (followed === scene) {
      return
    }

    followed = scene
    scene.addEventListener('pointerdown', (event) => {
      press(event, scene)
    })
    scene.addEventListener('pointermove', (event) => {
      move(event, scene)
    })
    scene.addEventListener('pointerup', lift)
    scene.addEventListener('pointercancel', lift)
  }

  function observe(next: BattlePlacement): void {
    placement = next
  }

  function reset(): void {
    fingers.clear()
    motion.reset()
  }

  return { ...motion, follow, observe, reset }
}
