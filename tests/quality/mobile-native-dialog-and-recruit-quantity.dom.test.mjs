import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let env
let root

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'fr' })
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 844, 390)
  setElementSize(root.querySelector('.mobile-top'), 844, 48)
  setElementSize(root.querySelector('.mobile-nav'), 844, 56, 334, 0)
  setElementSize(root.querySelector('#mobile-scene'), 600, 320, 48, 0)
  setElementSize(root.querySelector('#mobile-overview'), 240, 112, 48, 0)
  vi.advanceTimersByTime(500)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  env.restore()
  document.body.innerHTML = ''
})

it('draws the native dialog in its published bounds when there is no mobile presentation', () => {
  const scene = root.querySelector('#mobile-scene')
  const context = scene.getContext('2d')
  context.drawImage.mockClear()
  sendState({ mode: 'dialog', rect: { x: 110, y: 145, w: 360, h: 240 } }, env)
  vi.advanceTimersByTime(500)
  env.runFrame(550)
  expect(context.drawImage.mock.lastCall?.slice(0, 5)).toEqual([
    env.canvas,
    110,
    145,
    360,
    240,
  ])
})

it('ignores recruitment quantities outside the available stock', () => {
  const recruiting = {
    mode: 'recruit',
    turn: true,
    recruitAmount: 2,
    recruitMaximum: 5,
    recruitUnit: { id: 1, name: 'Piquier' },
  }
  sendState(recruiting, env)
  const quantity = root.querySelector('#recruit-number')
  const summary = root.querySelector('.recruit-summary')
  const renderedSummary = summary.firstChild
  expect(renderedSummary).not.toBeNull()
  sendState({ ...recruiting }, env)
  expect(summary.firstChild).toBe(renderedSummary)
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  quantity.value = '6'
  quantity.dispatchEvent(new Event('input'))
  quantity.value = '1.5'
  quantity.dispatchEvent(new Event('input'))
  expect(command).not.toHaveBeenCalled()
  quantity.value = '5'
  quantity.dispatchEvent(new Event('input'))
  expect(command).toHaveBeenCalledExactlyOnceWith(31, 5, 0, 0, 0, 0)
})

it('zooms the native castle panorama and restores the entire town', () => {
  sendState({ mode: 'map', turn: true }, env)
  sendState({ mode: 'town', turn: true, townName: 'Steadwick' }, env)
  vi.advanceTimersByTime(450)
  env.runFrame(500)
  const scene = root.querySelector('#mobile-scene')
  const draws = scene.getContext('2d').drawImage.mock.calls
  const nativeFrame = () =>
    draws.findLast(([source]) => source === env.canvas).slice(1, 5)
  expect(nativeFrame()).toEqual([0, 0, 800, 374])

  const zoom = root.querySelector('.town-zoom-control')
  expect(zoom.hidden).toBe(false)
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  zoom.click()
  env.runFrame(520)
  expect(nativeFrame()[2]).toBeLessThan(800)
  expect(zoom.textContent).toBe('− Zoom out')

  zoom.click()
  env.runFrame(540)
  expect(nativeFrame()).toEqual([0, 0, 800, 374])
  expect(zoom.textContent).toBe('＋ Zoom in')
  expect(command).not.toHaveBeenCalled()
})
