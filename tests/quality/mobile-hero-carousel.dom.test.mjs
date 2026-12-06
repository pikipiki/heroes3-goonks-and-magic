import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
} from './mobile-fixtures.mjs'

let environment
let navigation

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  navigation = document.querySelector('.mobile-nav')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('scrolls the hero list without selecting a hero and respects reduced motion', () => {
  sendState(sampleMapState, environment)
  const list = navigation.querySelector('.hero-movement-list')
  Object.defineProperties(list, {
    clientWidth: { value: 160 },
    scrollWidth: { value: 320 },
  })
  list.scrollBy = vi.fn()
  list.scrollLeft = 0
  list.dispatchEvent(new Event('scroll'))
  const previous = navigation.querySelector('[data-hero-scroll="-1"]')
  const next = navigation.querySelector('[data-hero-scroll="1"]')
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()

  expect(next.getAttribute('aria-label')).toBe('More heroes')
  expect(next.hidden).toBe(false)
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
})
