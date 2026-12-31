import { userEvent } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'

import { createBattleZoom } from '../../generated/web/battle-relief-zoom.mjs'
import { setElementSize } from './mobile-fixtures.mts'
import {
  controlPointerCapture,
  touchGestures,
} from './mobile-user-fixtures.mts'

const WHOLE = { scale: 1, x: 0, y: 0 }

afterEach(() => {
  document.body.replaceChildren()
})

function openZoom() {
  const scene = document.createElement('div')

  document.body.append(scene)
  setElementSize(scene, 200, 400)
  controlPointerCapture(scene, false)

  const zoom = createBattleZoom()

  zoom.follow(scene)
  zoom.follow(scene)

  const hand = touchGestures(userEvent.setup(), scene)

  return { zoom, scene, hand }
}

function keepPress(event: Event): void {
  event.stopImmediatePropagation()
}

type Opened = ReturnType<typeof openZoom>

async function spreadFingers({ hand }: Opened): Promise<void> {
  await hand.press(80, 200, 'TouchA')
  await hand.press(120, 200, 'TouchB')
  await hand.move(60, 200, 'TouchA')
  await hand.move(140, 200, 'TouchB')
}

it('brings the field closer under two fingers', async () => {
  const opened = openZoom()
  const { zoom, hand } = opened

  expect(zoom.next()).toEqual(WHOLE)

  await spreadFingers(opened)

  await hand.press(20, 20, 'TouchC')
  await hand.move(190, 390, 'TouchC')

  const { scale, x: across } = zoom.next()

  expect(scale).toBeCloseTo(2)
  expect(across).toBeCloseTo(0)

  await hand.release(140, 200, 'TouchB')
  await hand.move(80, 200, 'TouchA')

  expect(zoom.next().scale).toBeCloseTo(2)
  expect(zoom.next().x).toBeGreaterThan(across)

  await hand.release(80, 200, 'TouchA')
})

it('never leaves the field', async () => {
  const { zoom, hand } = openZoom()

  await hand.press(100, 200, 'TouchA')
  await hand.move(180, 40, 'TouchA')

  expect(zoom.next()).toEqual(WHOLE)

  await hand.release(180, 40, 'TouchA')
})

it('comes back to the whole field without a jump', async () => {
  const opened = openZoom()
  const { zoom } = opened

  await spreadFingers(opened)
  zoom.showWhole()

  const { scale: firstScale } = zoom.next()

  expect(firstScale).toBeGreaterThan(1)
  expect(firstScale).toBeLessThan(2)

  for (let picture = 0; picture < 40; picture += 1) {
    zoom.next()
  }

  expect(zoom.next()).toEqual(WHOLE)

  await spreadFingers(openZoom())
  zoom.reset()

  expect(zoom.next()).toEqual(WHOLE)
})

it('comes closer to a place and stays there', () => {
  const { zoom } = openZoom()

  zoom.approach({ x: -0.2, y: 0.1 })

  for (let picture = 0; picture < 40; picture += 1) {
    zoom.next()
  }

  const { scale, x: across, y: upward } = zoom.next()

  expect(scale).toBe(1.7)
  expect(across).toBeCloseTo(0.34)
  expect(upward).toBeCloseTo(-0.17)
})

it('follows a second finger whose press the battle keeps', async () => {
  const opened = openZoom()
  const { zoom, scene, hand } = opened

  await hand.press(80, 200, 'TouchA')
  scene.addEventListener('pointerdown', keepPress, true)
  await hand.press(120, 200, 'TouchB')
  await hand.move(121, 200, 'TouchB')
  await hand.move(160, 200, 'TouchB')

  expect(zoom.next().scale).toBeGreaterThan(1.5)
})

it('ignores a mouse that only passes over the field', async () => {
  const { zoom, scene } = openZoom()
  const user = userEvent.setup()

  await user.hover(scene)
  await user.pointer({ target: scene, coords: { clientX: 20, clientY: 30 } })

  expect(zoom.next()).toEqual(WHOLE)
})
