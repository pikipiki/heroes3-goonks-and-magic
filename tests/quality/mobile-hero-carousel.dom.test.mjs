import { expect as expectInteraction, userEvent, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment
let navigation

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  navigation = document.querySelector('.mobile-nav')
})

it('batches a map drag into one native pan and releases the gesture without selecting a tile', () => {
  const app = document.querySelector('#mobile-app')
  const map = app.querySelector('#mobile-scene')
  setElementSize(app, 390, 844)
  setElementSize(map, 390, 620, 48, 0)
  map.setPointerCapture = vi.fn()
  const {
    _vcmiMobileCommand: command,
    _vcmiMobilePan: pan,
    _vcmiMobilePointer: pointer,
  } = environment.runtime
  sendState(sampleMapState, environment)
  command.mockClear()
  pan.mockClear()
  pointer.mockClear()

  for (const [type, horizontal, vertical] of [
    ['pointerdown', 120, 180],
    ['pointermove', 140, 180],
    ['pointermove', 155, 192],
    ['pointerup', 155, 192],
  ]) {
    const event = new MouseEvent(type, {
      bubbles: true,
      clientX: horizontal,
      clientY: vertical,
    })
    Object.defineProperty(event, 'pointerId', { value: 1 })
    map.dispatchEvent(event)
  }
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
  const list = navigation.querySelector('.hero-movement-list')
  let contentWidth = 320
  Object.defineProperties(list, {
    clientWidth: { value: 160 },
    scrollWidth: { get: () => contentWidth },
  })
  setElementSize(list.parentElement, 160, 48)
  list.scrollBy = vi.fn()
  list.scrollLeft = 0
  list.dispatchEvent(new Event('scroll'))
  const previous = navigation.querySelector('[data-hero-scroll="-1"]')
  const next = navigation.querySelector('[data-hero-scroll="1"]')
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()

  expect(next.getAttribute('aria-label')).toBe('More heroes')
  expect(next.isConnected).toBe(true)
  expect(previous.disabled).toBe(true)
  next.click()
  expect(list.scrollBy).toHaveBeenLastCalledWith({
    left: 128,
    behavior: 'smooth',
  })

  list.scrollLeft = 160
  list.dispatchEvent(new Event('scroll'))
  expect(next.disabled).toBe(true)
  expect(previous.disabled).toBe(false)
  vi.mocked(matchMedia).mockReturnValueOnce({ matches: true })
  previous.click()
  expect(list.scrollBy).toHaveBeenLastCalledWith({
    left: -128,
    behavior: 'instant',
  })
  expect(list.scrollBy).toHaveBeenCalledTimes(2)
  expect(command).not.toHaveBeenCalled()

  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(
    within(navigation).getByRole('button', { name: 'Previous heroes' }),
  )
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

it('accepts a hero selection only while multiple choices belong to the active player', () => {
  const button = () => navigation.querySelector('[data-hero-index="1"]')
  const command = environment.runtime._vcmiMobileCommand
  sendState({ ...sampleMapState, turn: false }, environment)
  command.mockClear()
  expect(button().disabled).toBe(true)
  button().click()
  expect(command).not.toHaveBeenCalled()

  sendState(sampleMapState, environment)
  expect(button().disabled).toBe(false)
  button().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(4, 1, 0, 0, 0, 0)

  const previous = button()
  sendState(
    { ...sampleMapState, heroes: [sampleMapState.heroes[0]] },
    environment,
  )
  expect(button()).toBeNull()
  expect(previous.isConnected).toBe(false)
  expect(navigation.querySelector('[data-hero-index="0"]').disabled).toBe(true)
  previous.click()
  expect(command).toHaveBeenCalledTimes(1)
})
