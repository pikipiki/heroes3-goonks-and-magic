import { expect as expectInteraction, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { reportScroll } from './browser-signal-fixtures.mts'
import { pressStaleButton } from './mobile-game-fixtures.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'
import {
  controlPointerCapture,
  gameNavigation,
  gameScene,
  gameShell,
  playerControls,
  touchGestures,
} from './mobile-user-fixtures.mjs'

let environment
let app
let map
let navigation
let player

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  app = gameShell()
  map = gameScene(app)
  navigation = gameNavigation(app)
  player = playerControls(navigation)
})

it('batches a map drag into one native pan and releases the gesture without selecting a tile', async () => {
  setElementSize(app, 390, 844)
  setElementSize(map, 390, 620, 48, 0)
  controlPointerCapture(map, true)

  const {
    _vcmiMobileCommand: command,
    _vcmiMobilePan: pan,
    _vcmiMobilePointer: pointer,
  } = environment.runtime

  sendState(sampleMapState, environment)
  command.mockClear()
  pan.mockClear()
  pointer.mockClear()

  const finger = touchGestures(player.user, map)

  await finger.press(120, 180)
  await finger.move(140, 180)
  await finger.move(155, 192)
  await finger.release(155, 192)

  expect(pan).not.toHaveBeenCalled()

  environment.runFrame(550)

  expect(pan).toHaveBeenCalledOnce()

  const [[horizontal, vertical]] = pan.mock.calls

  expect(horizontal).toBeLessThan(0)
  expect(vertical).toBeLessThan(0)
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('scrolls the hero list without selecting a hero and respects reduced motion', async () => {
  sendState(sampleMapState, environment)

  const list = within(navigation).getByRole('list')
  let contentWidth = 320

  Object.defineProperties(list, {
    clientWidth: { value: 160 },
    scrollWidth: { get: () => contentWidth },
  })
  setElementSize(list.parentElement, 160, 48)
  list.scrollBy = vi.fn()
  list.scrollLeft = 0
  reportScroll(list)

  const previous = player.button('Previous heroes')
  const next = player.button('More heroes')
  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()

  expect(next.isConnected).toBe(true)
  expect(previous.disabled).toBe(true)

  await player.user.click(next)

  expect(list.scrollBy).toHaveBeenLastCalledWith({
    left: 128,
    behavior: 'smooth',
  })

  list.scrollLeft = 160
  reportScroll(list)

  expect(next.disabled).toBe(true)
  expect(previous.disabled).toBe(false)

  vi.mocked(matchMedia).mockReturnValueOnce({ matches: true })
  await player.user.click(previous)

  expect(list.scrollBy).toHaveBeenLastCalledWith({
    left: -128,
    behavior: 'instant',
  })
  expect(list.scrollBy).toHaveBeenCalledTimes(2)
  expect(command).not.toHaveBeenCalled()

  await player.press('Previous heroes')
  await expectInteraction(previous).toHaveFocus()
  contentWidth = 160

  for (const notify of environment.resizeObservers) notify()

  expect(previous.isConnected).toBe(false)
  expect(next.isConnected).toBe(false)

  await expectInteraction(
    within(navigation).getByRole('button', {
      pressed: true,
      name: /Catherine/,
    }),
  ).toHaveFocus()

  contentWidth = 320

  for (const notify of environment.resizeObservers) notify()

  const restored = within(navigation).getByRole('button', {
    name: 'Previous heroes',
  })

  expect(restored).not.toBe(previous)
  expect(restored.disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  sendState({ mode: 'menu' }, environment)

  expect(restored.isConnected).toBe(false)
  expect(
    within(navigation).queryByRole('button', { name: 'Previous heroes' }),
  ).toBeNull()
})

it('accepts a hero selection only while multiple choices belong to the active player', async () => {
  const heroes = () => within(navigation).getAllByRole('listitem')

  const button = (index = 1) =>
    heroes()[index] && within(heroes()[index]).getByRole('button')

  const command = environment.runtime._vcmiMobileCommand

  sendState({ ...sampleMapState, turn: false }, environment)
  command.mockClear()

  expect(button().disabled).toBe(true)

  await player.user.click(button())

  expect(command).not.toHaveBeenCalled()

  sendState(sampleMapState, environment)

  expect(button().disabled).toBe(false)

  await player.user.click(button())

  expect(command).toHaveBeenCalledExactlyOnceWith(4, 1, 0, 0, 0, 0)

  const previous = button()

  sendState(
    { ...sampleMapState, heroes: [sampleMapState.heroes[0]] },
    environment,
  )

  expect(heroes()).toHaveLength(1)
  expect(previous.isConnected).toBe(false)
  expect(button(0).disabled).toBe(true)

  await player.user.click(previous)

  expect(command).toHaveBeenCalledTimes(1)

  sendState({ mode: 'menu' }, environment)
  command.mockClear()

  pressStaleButton(app, '', { 'data-hero-scroll': '1' })

  expect(command).not.toHaveBeenCalled()
})
