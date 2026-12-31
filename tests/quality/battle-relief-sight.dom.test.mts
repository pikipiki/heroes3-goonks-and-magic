import { userEvent } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'

import { createBattleSight } from '../../generated/web/battle-relief-sight.mjs'
import { OPEN_FIELD } from '../../generated/web/battle-shots.mjs'
import { createBattleWatch } from '../../generated/web/battle-relief-watch.mjs'
import { setElementSize } from './mobile-fixtures.mts'
import {
  clearBattle,
  openRelief,
  prepareBattle,
} from './relief/battle-relief-fixtures.mts'
import {
  controlPointerCapture,
  touchGestures,
} from './mobile-user-fixtures.mts'

import type {
  BattleSightView,
  BattleWatch,
  SightHold,
  SightRules,
} from '../../src/browser/battle-relief.types.mts'
import type { BattleShot } from '../../src/browser/battle-shots.types.mts'
import type { BattlePoint } from '../../src/browser/battle-state.mts'
import type {
  BattlePlacement,
  BattleSight,
} from '../../src/browser/relief/contracts/battle.types.mts'

const GOAL: BattleShot = OPEN_FIELD
const WHOLE = { ...GOAL, turn: 0, tilt: 0 }
const FREE: SightRules = { limits: undefined, guide: undefined }
const LONG = 60_000

afterEach(() => {
  document.body.replaceChildren()
})

function keepPress(event: Event): void {
  event.stopImmediatePropagation()
}

function samePoint(point: BattlePoint): BattlePoint {
  return point
}

const PLACEMENT: BattlePlacement = {
  scale: 1,
  left: 0,
  top: 0,
  areas: [{ name: '7', left: 80, right: 120, top: 180, bottom: 220 }],
  project: samePoint,
  unproject: samePoint,
}

function openSight(rules = FREE, placement?: BattlePlacement) {
  const scene = document.createElement('div')

  document.body.append(scene)
  setElementSize(scene, 200, 400)
  controlPointerCapture(scene, false)

  let moment = 0
  const sight: BattleSightView = createBattleSight(() => moment)

  sight.follow(scene, rules)
  sight.follow(scene, rules)

  if (placement) {
    sight.observe(placement)
  }

  const hand = touchGestures(userEvent.setup(), scene)

  function next(goal = GOAL, hold: SightHold = 'free'): BattleSight {
    return sight.next(goal, hold)
  }

  function settle(goal = GOAL, hold: SightHold = 'free'): BattleSight {
    moment += LONG

    return next(goal, hold)
  }

  function advance(duration: number): void {
    moment += duration
  }

  next()

  return { sight, scene, hand, next, settle, advance }
}

type Opened = ReturnType<typeof openSight>

async function spreadFingers({ hand }: Opened): Promise<void> {
  await hand.press(80, 200, 'TouchA')
  await hand.press(120, 200, 'TouchB')
  await hand.move(60, 200, 'TouchA')
  await hand.move(140, 200, 'TouchB')
}

async function dragFinger(
  { hand }: Opened,
  from: BattlePoint,
  place: BattlePoint,
): Promise<void> {
  await hand.press(from.x, from.y, 'TouchA')
  await hand.move(place.x, place.y, 'TouchA')
  await hand.release(place.x, place.y, 'TouchA')
}

it('eases from one shot to the next', () => {
  const { next, settle, advance } = openSight()
  const goal = { x: 600, y: 230, width: 285, facing: 60, pitch: 47 }

  expect(next(goal)).toEqual(WHOLE)

  advance(100)

  const { x: across, width } = next(goal)

  expect(across).toBeGreaterThan(GOAL.x)
  expect(across).toBeLessThan(500)
  expect(width).toBeLessThan(GOAL.width)

  const arrived = settle(goal)

  expect(arrived.x).toBeCloseTo(600)
  expect(arrived.pitch).toBeCloseTo(47)
})

it('brings the field closer under two fingers', async () => {
  const opened = openSight(FREE, PLACEMENT)
  const { next, hand } = opened

  await spreadFingers(opened)

  await hand.press(20, 20, 'TouchC')
  await hand.move(190, 390, 'TouchC')

  const { width, turn } = next()

  expect(width).toBeCloseTo(GOAL.width / 2)
  expect(turn).toBe(0)

  await hand.release(140, 200, 'TouchB')
  await hand.release(60, 200, 'TouchA')
})

it('keeps the place between the fingers', async () => {
  const opened = openSight(FREE, PLACEMENT)

  await spreadFingers(opened)

  const { x: across, y: away } = opened.next()

  expect((across - 100) / (GOAL.x - 100)).toBeCloseTo(0.5, 1)
  expect((away - 200) / (GOAL.y - 200)).toBeCloseTo(0.5, 1)
})

it('keeps the whole view of an action, not a closer one', async () => {
  const opened = openSight(FREE, PLACEMENT)
  const { settle } = opened

  await spreadFingers(opened)

  expect(settle(GOAL, 'aim').width).toBeCloseTo(GOAL.width)
  expect(settle().width).toBeCloseTo(GOAL.width / 2)

  const acting = settle(GOAL, 'held')

  expect(acting.width).toBeCloseTo(GOAL.width)
  expect(acting.x).toBeCloseTo(GOAL.x)
  expect(settle().x).toBeCloseTo(GOAL.x)
})

it('keeps the size chosen during an action', async () => {
  const opened = openSight(FREE, PLACEMENT)

  opened.next(GOAL, 'held')
  await spreadFingers(opened)

  expect(opened.settle(GOAL, 'held').width).toBeCloseTo(GOAL.width)
  expect(opened.settle().width).toBeCloseTo(GOAL.width / 2)
})

it('follows a second finger whose press the battle keeps', async () => {
  const { scene, hand, next } = openSight(FREE, PLACEMENT)

  await hand.press(80, 200, 'TouchA')
  scene.addEventListener('pointerdown', keepPress, true)
  await hand.press(120, 200, 'TouchB')
  await hand.move(121, 200, 'TouchB')
  await hand.move(160, 200, 'TouchB')

  expect(next().width).toBeLessThan(GOAL.width / 1.5)
})

it('waits for the field before it brings it closer', async () => {
  const opened = openSight()

  await spreadFingers(opened)

  expect(opened.next()).toEqual(WHOLE)
})

it('turns around the field under one finger', async () => {
  const opened = openSight()

  await dragFinger(opened, { x: 100, y: 200 }, { x: 105, y: 200 })

  expect(opened.next()).toEqual(WHOLE)

  await dragFinger(opened, { x: 50, y: 200 }, { x: 150, y: 300 })

  const { turn, tilt, width } = opened.next()

  expect(turn).toBeCloseTo(-22)
  expect(opened.sight.turn()).toBe(turn)
  expect(tilt).toBeCloseTo(9)
  expect(width).toBe(GOAL.width)
})

it('never turns behind the walls of a siege', async () => {
  const limits = { lowest: -12, highest: 12 }
  const opened = openSight({ limits, guide: undefined })

  await dragFinger(opened, { x: 0, y: 200 }, { x: 190, y: 200 })

  expect(opened.next().turn).toBe(-12)
})

it('keeps the walls in front', async () => {
  prepareBattle()

  const { view } = openRelief()
  const { scene } = view
  const watch: BattleWatch = createBattleWatch()
  const picture = { picture: scene, version: 1 }
  const siege = { cells: [], picture }

  setElementSize(scene, 200, 400)
  controlPointerCapture(scene, false)
  watch.follow(view, siege)

  const hand = touchGestures(userEvent.setup(), scene)

  for (let count = 0; count < 3; count += 1) {
    await hand.press(0, 200, 'TouchA')
    await hand.move(190, 200, 'TouchA')
    await hand.release(190, 200, 'TouchA')
  }

  const { sight } = watch.follow(view, siege)

  expect(sight.turn).toBe(-88)

  clearBattle()
})

it('forgets every gesture for a new battle', async () => {
  const opened = openSight(FREE, PLACEMENT)
  const { sight, next } = opened

  await dragFinger(opened, { x: 0, y: 200 }, { x: 190, y: 200 })
  await spreadFingers(opened)
  sight.reset()

  expect(next()).toEqual(WHOLE)
})

it('comes closer to a place, then shows the usual view', () => {
  const { sight, settle } = openSight()
  const place = { x: 616, y: 230 }

  sight.zoomTo(0.5)
  sight.centreOn(place, GOAL)

  const near = settle()

  expect(near.width).toBeCloseTo(GOAL.width / 2)
  expect(near.x).toBeCloseTo(GOAL.x + 170)
  expect(near.y).toBeCloseTo(GOAL.y - 88)

  sight.zoomTo(1)
  sight.centreOn(place, GOAL)

  expect(settle().x).toBeCloseTo(GOAL.x)
})

it('never leaves the field', async () => {
  const opened = openSight(FREE, PLACEMENT)
  const { hand, next } = opened

  await hand.press(0, 0, 'TouchA')
  await hand.press(30, 0, 'TouchB')

  for (let count = 0; count < 4; count += 1) {
    await hand.move(-900, -900, 'TouchA')
    await hand.move(-870, -900, 'TouchB')
    await hand.move(0, 0, 'TouchA')
    await hand.move(30, 0, 'TouchB')
  }

  const { x: across, y: away, width } = next()

  expect(Math.abs(across - GOAL.x)).toBeLessThanOrEqual(330)
  expect(Math.abs(away - GOAL.y)).toBeLessThanOrEqual(250)
  expect(width).toBeGreaterThanOrEqual(GOAL.width * 0.4)
  expect(width).toBeLessThanOrEqual(GOAL.width * 1.3)
})

it('moves the aimed place when the finger starts on the enemy', async () => {
  const lead = vi.fn()
  const guide = { target: '7', lead }
  const opened = openSight({ limits: undefined, guide }, PLACEMENT)

  await dragFinger(opened, { x: 100, y: 200 }, { x: 150, y: 210 })

  expect(lead).toHaveBeenCalledWith({ x: 150, y: 210 })
  expect(opened.next()).toEqual(WHOLE)

  await dragFinger(opened, { x: 20, y: 20 }, { x: 70, y: 20 })

  expect(lead).toHaveBeenCalledOnce()
  expect(opened.next().turn).not.toBe(0)
})

it('ignores a mouse that only passes over the field', async () => {
  const { scene, next } = openSight()
  const user = userEvent.setup()

  await user.hover(scene)
  await user.pointer({ target: scene, coords: { clientX: 20, clientY: 30 } })

  expect(next()).toEqual(WHOLE)
})
