import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
  setOverviewSize,
} from './mobile-fixtures.mjs'
import { sampleTownState } from './town-building-menu-fixtures.mjs'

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
  setOverviewSize(240, 112, 48, 0)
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

it('zooms a native dialog in place and preserves its original canvas bounds', () => {
  const scene = root.querySelector('#mobile-scene')
  const context = scene.getContext('2d')
  const command = env.runtime._vcmiMobileCommand
  const canvasFrame = () =>
    context.drawImage.mock.calls.findLast(([source]) => source === env.canvas)
  sendState({ mode: 'map', turn: false }, env)
  sendState({ mode: 'dialog', rect: { x: 110, y: 145, w: 360, h: 240 } }, env)
  vi.advanceTimersByTime(450)
  env.runFrame(560)
  const original = canvasFrame()
  command.mockClear()
  expect(original.slice(1, 5)).toEqual([110, 145, 360, 240])

  const zoomIn = screen.getByLabelText(/^(?:Zoomer|Zoom in)$/u)
  for (let press = 0; press < 4; press += 1) zoomIn.click()
  env.runFrame(580)
  expect(canvasFrame()[3]).toBeLessThan(original[3])
  expect(canvasFrame()[4]).toBeLessThan(original[4])
  const zoomOut = screen.getByLabelText(/^(?:Dézoomer|Zoom out)$/u)
  for (let press = 0; press < 4; press += 1) zoomOut.click()
  env.runFrame(600)
  expect(canvasFrame()).toEqual(original)
  expect(command).not.toHaveBeenCalled()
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

it('keeps only the active cancellation control while recruiting', () => {
  const command = env.runtime._vcmiMobileCommand
  sendState({ mode: 'town', turn: true, townName: 'Steadwick' }, env)
  sendState(
    {
      mode: 'recruit',
      turn: true,
      recruitAmount: 1,
      recruitMaximum: 5,
      recruitUnit: { id: 1, name: 'Piquier' },
    },
    env,
  )
  const actions = root.querySelectorAll('[data-ui="cancel-recruit"]')
  expect(actions).toHaveLength(1)
  const [close] = actions
  expect(close.closest('.creature-presentation')).not.toBeNull()
  command.mockClear()
  close.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(33, 0, 0, 0, 0, 0)

  sendState({ mode: 'town', turn: true, townName: 'Steadwick' }, env)
  expect(root.querySelector('[data-ui="cancel-recruit"]')).toBeNull()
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

const adibou = {
  id: 190,
  level: 7,
  rank: 0,
  name: 'Adibou',
  built: true,
  count: 2,
  cost: [0, 0, 0, 0, 0, 0, 3500],
}
const royalAdibou = { ...adibou, id: 191, rank: 1, name: 'Adibou royal' }

it.each([
  { language: 'fr', purchase: 'Recruter', maximum: 'Tout' },
  { language: 'en', purchase: 'Recruit', maximum: 'All' },
])(
  'keeps the typed quantity and waits for the full garrison receipt in $language',
  ({ language, purchase, maximum }) => {
    localeSession.language = language
    setElementSize(root, 390, 844)
    setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
    const slots = [
      { ...adibou, count: 2 },
      { ...royalAdibou, count: 6 },
      { ...adibou, count: 3 },
    ]
    const town = sampleTownState({ armies: [{ id: 5, slots }] })
    const shop = {
      ...town,
      mode: 'recruit',
      recruitUnit: adibou,
      recruitAmount: 1,
      recruitMaximum: 5,
    }
    const confirm = () => root.querySelector('[data-ui="confirm-recruit"]')
    const max = () => root.querySelector('[data-ui="max-recruit"]')
    const toast = () => root.querySelector('.toast-mobile')
    const command = env.runtime._vcmiMobileCommand
    const showTown = (snapshot) => {
      sendState(snapshot, env)
      vi.advanceTimersByTime(450)
      env.runFrame(500)
      env.runFrame(520)
      expect(root.dataset.mode).toBe('town')
    }

    showTown(town)
    sendState(
      { ...shop, turn: false, recruitAmount: 0, recruitMaximum: 0 },
      env,
    )
    expect(confirm().textContent).toBe(purchase)
    expect(confirm().disabled).toBe(true)
    expect(max().textContent).toBe(maximum)
    expect(max().disabled).toBe(true)
    const amount = root.querySelector('#recruit-number')
    expect(amount.disabled).toBe(true)

    sendState(shop, env)
    expect(amount.disabled).toBe(false)
    expect(amount.max).toBe('5')
    amount.focus()
    amount.value = '2.5'
    sendState({ ...shop, recruitAmount: 2 }, env)
    expect(amount.value).toBe('2.5')
    command.mockClear()
    confirm().click()
    expect(command).not.toHaveBeenCalled()
    amount.value = '0'
    confirm().click()
    expect(command).not.toHaveBeenCalled()
    amount.value = '2'
    confirm().click()
    expect(command.mock.calls).toEqual([
      [31, 2, 0, 0, 0, 0],
      [32, 0, 0, 0, 0, 0],
    ])

    const receipt = (total) => ({
      ...town,
      armies: [
        {
          id: 5,
          slots: [
            { ...adibou, count: total - 3 },
            { ...royalAdibou, count: 8 },
            slots[2],
          ],
        },
      ],
    })
    showTown(receipt(6))
    expect(screen.queryByText(/^Recrutement confirmé/u)).toBeNull()
    showTown(receipt(7))
    expect(toast().textContent).toContain('Recrutement confirmé : 2 Adibou')
    vi.advanceTimersByTime(3000)
    showTown(receipt(7))
    expect(screen.queryByText(/^Recrutement confirmé/u)).toBeNull()
  },
)
