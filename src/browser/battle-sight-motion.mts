import type { BattlePoint } from './battle-state.mjs'
import type { BattleShot } from './battle-shots.types.mjs'
import type {
  SightHold,
  SightMotion,
  SightView,
  TurnLimits,
} from './battle-relief.types.mjs'
import type { BattleSight } from './relief/contracts/battle.types.mjs'

const ZOOMS = { lowest: 0.4, highest: 1.3 }
const REACH = { x: 330, y: 250 }
const FOLLOW_SHARE = { x: 0.85, y: 0.88 }
const SPEED = 3.2
const MILLISECONDS = 1000
const TURN_SPEED = 0.22
const TILT_SPEED = 0.09
const TILTS = { lowest: -14, highest: 32 }
const FULL_TURN = 360
const WHOLE_VIEW: SightView = { x: 0, y: 0, zoom: 1 }
const FACING = { turn: 0, tilt: 0 }

function within(value: number, lowest: number, highest: number): number {
  return Math.min(highest, Math.max(lowest, value))
}

function towards(from: number, target: number, share: number): number {
  return from + (target - from) * share
}

function easeView(
  from: SightView,
  target: SightView,
  share: number,
): SightView {
  const across = towards(from.x, target.x, share)
  const away = towards(from.y, target.y, share)
  const zoom = towards(from.zoom, target.zoom, share)

  return { x: across, y: away, zoom }
}

function easeShot(
  from: BattleShot,
  target: BattleShot,
  share: number,
): BattleShot {
  const across = towards(from.x, target.x, share)
  const away = towards(from.y, target.y, share)
  const width = towards(from.width, target.width, share)
  const facing = towards(from.facing, target.facing, share)
  const pitch = towards(from.pitch, target.pitch, share)

  return { x: across, y: away, width, facing, pitch }
}

function heldView(hand: SightView, hold: SightHold): SightView {
  if (hold === 'free') {
    return hand
  }

  const zoom = hold === 'aim' ? 1 : Math.max(1, hand.zoom)

  return { ...WHOLE_VIEW, zoom }
}

export function createSightMotion(clock: () => number): SightMotion {
  let shot: BattleShot | undefined
  let shown = WHOLE_VIEW
  let hand = WHOLE_VIEW
  let facing = FACING
  let held: SightHold = 'held'
  let last = 0

  function turn(): number {
    return facing.turn
  }

  function rotate(distance: BattlePoint, limits: TurnLimits | undefined): void {
    const wanted = facing.turn - distance.x * TURN_SPEED
    const wantedTilt = facing.tilt + distance.y * TILT_SPEED
    const next = limits
      ? within(wanted, limits.lowest, limits.highest)
      : wanted % FULL_TURN
    const tilt = within(wantedTilt, TILTS.lowest, TILTS.highest)

    facing = { turn: next, tilt }
  }

  function pinch(
    start: BattlePoint,
    finish: BattlePoint,
    spread: number,
  ): void {
    const wanted = within(hand.zoom / spread, ZOOMS.lowest, ZOOMS.highest)

    if (held !== 'free' || !shot) {
      hand = { ...hand, zoom: wanted }

      return
    }

    const ratio = wanted / shown.zoom
    const across = shot.x + shown.x + start.x - finish.x
    const away = shot.y + shown.y + start.y - finish.y
    const wantedAcross = start.x + (across - start.x) * ratio - shot.x
    const wantedAway = start.y + (away - start.y) * ratio - shot.y

    hand = {
      x: within(wantedAcross, -REACH.x, REACH.x),
      y: within(wantedAway, -REACH.y, REACH.y),
      zoom: wanted,
    }
    shown = hand
  }

  function centreOn(place: BattlePoint, field: BattlePoint): void {
    const share = within((1 - hand.zoom) * 2, 0, 1)
    const across = (place.x - field.x) * FOLLOW_SHARE.x * share
    const away = (place.y - field.y) * FOLLOW_SHARE.y * share

    hand = { ...hand, x: across, y: away }
  }

  function zoom(): number {
    return hand.zoom
  }

  function zoomTo(wanted: number): void {
    hand = { ...hand, zoom: wanted }
  }

  function reset(): void {
    shot = undefined
    shown = WHOLE_VIEW
    hand = WHOLE_VIEW
    facing = FACING
    held = 'held'
  }

  function next(goal: BattleShot, hold: SightHold): BattleSight {
    const moment = clock()
    const elapsed = (moment - last) / MILLISECONDS
    const share = 1 - Math.exp(-elapsed * SPEED)

    last = moment
    held = hold

    if (hold === 'held') {
      hand = { ...WHOLE_VIEW, zoom: hand.zoom }
    }

    shot = shot ? easeShot(shot, goal, share) : goal
    shown = easeView(shown, heldView(hand, hold), share)

    const across = shot.x + shown.x
    const away = shot.y + shown.y
    const width = shot.width * shown.zoom

    return { ...shot, ...facing, x: across, y: away, width }
  }

  return { turn, rotate, pinch, centreOn, zoom, zoomTo, reset, next }
}
