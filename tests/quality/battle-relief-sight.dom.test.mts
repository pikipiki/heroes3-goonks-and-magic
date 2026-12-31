import { userEvent } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'

import { createBattleSight } from '../../generated/web/battle-relief-sight.mjs'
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

import type { SightRules } from '../../src/browser/battle-relief.types.mts'
import type { BattlePoint } from '../../src/browser/battle-state.mts'
import type { BattlePlacement } from '../../src/browser/relief/contracts/battle.types.mts'

const WHOLE = { scale: 1, x: 400, y: 312, turn: 0, tilt: 0 }
const FREE: SightRules = { limits: undefined, guide: undefined }
const PICTURES = 60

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

  const sight = createBattleSight()

  sight.follow(scene, rules)
  sight.follow(scene, rules)

  if (placement) {
    sight.observe(placement)
  }

  const hand = touchGestures(userEvent.setup(), scene)

  function settle() {
    for (let picture = 0; picture < PICTURES; picture += 1) {
      sight.next()
    }

    return sight.next()
  }

  return { sight, scene, hand, settle }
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

it('brings the field closer under two fingers', async () => {
  const opened = openSight(FREE, PLACEMENT)
  const { sight, hand } = opened

  expect(sight.next()).toEqual(WHOLE)

  await spreadFingers(opened)

  await hand.press(20, 20, 'TouchC')
  await hand.move(190, 390, 'TouchC')

  const { scale, turn } = sight.next()

  expect(scale).toBeCloseTo(2)
  expect(turn).toBe(0)

  await hand.release(140, 200, 'TouchB')
  await hand.release(60, 200, 'TouchA')
})

it('follows a second finger whose press the battle keeps', async () => {
  const { sight, scene, hand } = openSight(FREE, PLACEMENT)

  await hand.press(80, 200, 'TouchA')
  scene.addEventListener('pointerdown', keepPress, true)
  await hand.press(120, 200, 'TouchB')
  await hand.move(121, 200, 'TouchB')
  await hand.move(160, 200, 'TouchB')

  expect(sight.next().scale).toBeGreaterThan(1.5)
})

it('waits for the field before it brings it closer', async () => {
  const opened = openSight()

  await spreadFingers(opened)

  expect(opened.sight.next()).toEqual(WHOLE)
})

it('turns around the field under one finger', async () => {
  const opened = openSight()
  const { sight } = opened

  await dragFinger(opened, { x: 100, y: 200 }, { x: 105, y: 200 })

  expect(sight.next()).toEqual(WHOLE)

  await dragFinger(opened, { x: 50, y: 200 }, { x: 150, y: 300 })

  const { turn, tilt, scale } = sight.next()

  expect(turn).toBeCloseTo(-22)
  expect(tilt).toBeCloseTo(9)
  expect(scale).toBe(1)
})

it('never turns behind the walls of a siege', async () => {
  const limits = { lowest: -12, highest: 12 }
  const opened = openSight({ limits, guide: undefined })

  await dragFinger(opened, { x: 0, y: 200 }, { x: 190, y: 200 })

  expect(opened.sight.next().turn).toBe(-12)
})

it.each([
  { isWide: false, turn: -41.8 },
  { isWide: true, turn: -12 },
])('keeps the walls in front, wide $isWide', async ({ isWide, turn }) => {
  prepareBattle()

  const { view } = openRelief()
  const { scene } = view
  const watch = createBattleWatch()
  const picture = { picture: scene, version: 1 }
  const siege = { cells: [], picture, drawn: undefined }

  setElementSize(scene, 200, 400)
  controlPointerCapture(scene, false)
  watch.follow({ ...view, isWide }, siege)

  const hand = touchGestures(userEvent.setup(), scene)

  await hand.press(0, 200, 'TouchA')
  await hand.move(190, 200, 'TouchA')
  await hand.release(190, 200, 'TouchA')

  const { sight } = watch.follow({ ...view, isWide }, siege)

  expect(sight.turn).toBeCloseTo(turn)

  clearBattle()
})

it('comes back the short way around', async () => {
  const opened = openSight()
  const { sight, settle } = opened

  for (let count = 0; count < 5; count += 1) {
    await dragFinger(opened, { x: 0, y: 200 }, { x: 190, y: 200 })
  }

  const { turn } = sight.next()

  expect(turn).toBeCloseTo(-209)

  sight.showWhole()

  expect(sight.next().turn).toBeLessThan(turn)
  expect(settle()).toEqual(WHOLE)

  await dragFinger(opened, { x: 0, y: 200 }, { x: 190, y: 200 })
  sight.reset()

  expect(sight.next()).toEqual(WHOLE)
})

it('comes closer to a place, then goes back to the former view', () => {
  const { sight, settle } = openSight()

  sight.approach({ x: 700, y: 154 }, 2, -38)
  sight.approach({ x: 700, y: 154 }, 2, -38)

  const near = settle()

  expect(near.scale).toBe(2)
  expect(near.x).toBe(700)
  expect(near.turn).toBe(-38)

  sight.approach({ x: 600, y: 200 }, 2)

  expect(settle().turn).toBe(-38)

  sight.stepBack()

  expect(settle()).toEqual(WHOLE)

  sight.stepBack()

  expect(sight.next()).toEqual(WHOLE)
})

it('never leaves the field', () => {
  const { sight, settle } = openSight()

  sight.approach({ x: 9000, y: -9000 }, 9)

  const { x: across, y: away, scale } = settle()

  expect(across).toBe(745)
  expect(away).toBe(62)
  expect(scale).toBe(3.4)
})

it('moves the aimed place when the finger starts on the enemy', async () => {
  const lead = vi.fn()
  const guide = { target: '7', lead }
  const opened = openSight({ limits: undefined, guide }, PLACEMENT)

  await dragFinger(opened, { x: 100, y: 200 }, { x: 150, y: 210 })

  expect(lead).toHaveBeenCalledWith({ x: 150, y: 210 })
  expect(opened.sight.next()).toEqual(WHOLE)

  await dragFinger(opened, { x: 20, y: 20 }, { x: 70, y: 20 })

  expect(lead).toHaveBeenCalledOnce()
  expect(opened.sight.next().turn).not.toBe(0)
})

it('ignores a mouse that only passes over the field', async () => {
  const { sight, scene } = openSight()
  const user = userEvent.setup()

  await user.hover(scene)
  await user.pointer({ target: scene, coords: { clientX: 20, clientY: 30 } })

  expect(sight.next()).toEqual(WHOLE)
})
