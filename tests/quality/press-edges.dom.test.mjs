import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { screen, userEvent } from 'storybook/test'
import { protectBattleControls } from '../../web/battle-controls.mjs'
import { protectMenuButtons } from '../../web/menu-press.mjs'
import {
  bindPress,
  notifyProtectedKeyboardActivation,
  protectTouchClicks,
} from '../../web/mobile-press.mjs'
import { elementOf, nodeOf } from '../../web/press-target.mjs'

const place = { left: 10, top: 10, width: 200, height: 48 }
let now = 0
const clock = () => now
let root
let button
let activate

beforeEach(() => {
  root = document.createElement('main')
  button = document.createElement('button')
  button.textContent = 'Towns'
  root.append(button)
  document.body.append(root)
  button.getBoundingClientRect = () => ({
    ...place,
    right: place.left + place.width,
    bottom: place.top + place.height,
  })
  document.elementFromPoint = () => button
  activate = vi.fn()
})

afterEach(() => {
  now += 10_000
  document.body.replaceChildren()
  delete document.elementFromPoint
})

async function drag(distance, beforeRelease = () => {}) {
  const user = userEvent.setup()
  const start = { clientX: 40, clientY: 34 }
  const target = screen.getByRole('button', { name: 'Towns' })
  await user.pointer({ keys: '[TouchA>]', target, coords: start })
  beforeRelease(target)
  const coords = { ...start, clientX: start.clientX + distance }
  await user.pointer({ keys: '[/TouchA]', target, coords })
}

it.each([
  [12, 1],
  [13, 0],
])('a menu press that slides %i px activates %i time', async (slide, count) => {
  protectMenuButtons(root, activate, { clock })
  await drag(slide)
  expect(activate).toHaveBeenCalledTimes(count)
})

it.each([
  [14, 1],
  [15, 0],
])('a map press that slides %i px activates %i time', async (slide, count) => {
  button.addEventListener('click', activate)
  protectTouchClicks(root)
  await drag(slide)
  expect(activate).toHaveBeenCalledTimes(count)
})

it('a menu press is dropped when the browser takes the finger back', async () => {
  const listen = vi.spyOn(root, 'addEventListener')
  protectMenuButtons(root, activate, { clock })
  const [, loseCapture] = listen.mock.calls.find(
    ([type]) => type === 'lostpointercapture',
  )
  const press = vi.fn(({ pointerId }) => pointerId)
  window.addEventListener('pointerdown', press, { capture: true, once: true })
  await drag(0, () => loseCapture({ pointerId: press.mock.results[0].value }))
  expect(activate).not.toHaveBeenCalled()
})

it('a menu ignores the click that a slow browser sends after the press', async () => {
  protectMenuButtons(root, activate, { clock: () => (now += 1000) })
  await drag(0)
  expect(activate).toHaveBeenCalledOnce()
})

it('a press on the text of a menu activates nothing', async () => {
  const text = document.createElement('p')
  text.textContent = 'Goonkville'
  root.append(text)
  protectMenuButtons(root, activate, { clock })
  const user = userEvent.setup()
  await user.pointer({
    keys: '[TouchA]',
    target: screen.getByText('Goonkville'),
  })
  expect(activate).not.toHaveBeenCalled()
})

it('a control with its own press is activated once inside the map', async () => {
  bindPress(button, activate)
  protectTouchClicks(root)
  await drag(0)
  expect(activate).toHaveBeenCalledOnce()
})

it('a key press kept by the menu also reopens the clicks of the map', async () => {
  const listen = vi.spyOn(root, 'addEventListener')
  protectTouchClicks(root, { clock: () => 0 })
  const receive = listen.mock.calls.findLast(([type]) => type === 'click')[1]
  const click = {
    detail: 0,
    isTrusted: true,
    target: button,
    preventDefault: vi.fn(),
    stopImmediatePropagation: vi.fn(),
  }
  await drag(0)
  receive(click)
  expect(click.preventDefault).toHaveBeenCalledOnce()

  notifyProtectedKeyboardActivation(root, { key: ' ', target: null })
  receive(click)
  expect(click.preventDefault).toHaveBeenCalledOnce()
})

it('a click without a pointer still activates a control during a battle', () => {
  root.className = 'mobile-nav'
  root.dataset.mode = 'battle'
  button.addEventListener('click', activate)
  protectBattleControls(root)
  screen.getByRole('button', { name: 'Towns' }).click()
  expect(activate).toHaveBeenCalledOnce()
})

it('a key press kept by the menu reopens the clicks a finger had closed', async () => {
  const listen = vi.spyOn(button, 'addEventListener')
  bindPress(button, activate, { clock: () => 0 })
  const receive = listen.mock.calls.find(([type]) => type === 'click')[1]
  const click = { detail: 0, isTrusted: true, stopPropagation: vi.fn() }
  await drag(0)
  receive(click)
  expect(activate).toHaveBeenCalledOnce()

  notifyProtectedKeyboardActivation(root, { key: 'Enter', target: null })
  receive(click)
  expect(activate).toHaveBeenCalledOnce()

  notifyProtectedKeyboardActivation(root, { key: 'Enter', target: button })
  receive(click)
  expect(activate).toHaveBeenCalledTimes(2)
})

it('events sent by the page itself have no element to press', () => {
  expect(elementOf(null)).toBeNull()
  expect(elementOf(document)).toBeNull()
  expect(elementOf(button)).toBe(button)
  expect(nodeOf(null)).toBeNull()
  expect(nodeOf(window)).toBeNull()
  expect(nodeOf(document)).toBe(document)
})
