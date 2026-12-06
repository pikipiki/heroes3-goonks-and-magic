import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import {
  battleLossEstimates,
  setBattleLossEstimates,
} from '../../web/battle-preferences.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  installMobileEnv,
  sampleMapState,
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
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('.mobile-top'), 390, 48)
  setElementSize(root.querySelector('.mobile-nav'), 390, 56, 788, 0)
  setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
  setElementSize(root.querySelector('#mobile-overview'), 240, 240, 48, 0)
  vi.advanceTimersByTime(500)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  env.restore()
  document.body.replaceChildren()
})

it('labels the English aerial view and restores hero centering after its receipt', () => {
  const command = env.runtime._vcmiMobileCommand
  const center = root.querySelector('[data-ui="center"]')
  const previousLanguage = localeSession.language
  try {
    localeSession.language = 'en'
    sendState({ ...sampleMapState, worldView: true }, env)
    expect(center.textContent).toBe('🗺️ Normal view')
    expect(center.getAttribute('aria-label')).toBe(
      'Exit aerial view and return to hero',
    )
    command.mockClear()
    center.click()
    expect(command).toHaveBeenCalledExactlyOnceWith(87, 0, 0, 0, 0, 0)
    sendState({ ...sampleMapState, worldView: false }, env)
    expect(center.textContent).toBe('◎ Hero')
    expect(center.getAttribute('aria-label')).toBe('Center on hero')
  } finally {
    localeSession.language = previousLanguage
  }
})

it('leaves overview keys alone until the map has a drawable region', () => {
  const overview = root.querySelector('#mobile-overview')
  const pointer = env.runtime._vcmiMobilePointer
  const keydown = (key) => {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
    })
    overview.dispatchEvent(event)
    return event.defaultPrevented
  }
  sendState({ mode: 'menu' }, env)
  pointer.mockClear()
  expect(keydown('ArrowRight')).toBe(false)

  sendState({ ...sampleMapState, mapOverview: undefined }, env)
  expect(keydown('Tab')).toBe(false)
  expect(keydown('ArrowRight')).toBe(true)
  expect(pointer).not.toHaveBeenCalled()

  sendState(sampleMapState, env)
  env.runFrame(2500)
  expect(keydown('ArrowRight')).toBe(true)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    5,
  )
})

it('ignores a tap in the minimap border and centers the playable region', () => {
  const overview = root.querySelector('#mobile-overview')
  const pointer = env.runtime._vcmiMobilePointer
  const mapOverview = {
    ...sampleMapState.mapOverview,
    rect: { ...sampleMapState.mapOverview.rect, h: 96 },
  }
  sendState({ ...sampleMapState, mapOverview }, env)
  expect(overview.hidden).toBe(false)
  pointer.mockClear()

  const tap = (clientY) =>
    overview.dispatchEvent(
      new MouseEvent('pointerdown', { clientX: 120, clientY, bubbles: true }),
    )
  tap(54)
  expect(pointer).not.toHaveBeenCalled()
  tap(168)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(682, 74, 5)
})

it('keeps the map zoom label in sync with the current magnification', () => {
  sendState({ mode: 'menu' }, env)
  sendState(sampleMapState, env)
  env.runFrame(3000)
  const overview = root.querySelector('[data-ui="overview"]')
  expect(overview.getAttribute('aria-label')).toBe('Vue large')

  overview.click()
  env.runFrame(3020)
  expect(overview.getAttribute('aria-label')).toBe('Vue normale')
  overview.click()
  env.runFrame(3040)
  expect(overview.getAttribute('aria-label')).toBe('Vue large')

  sendState({ ...sampleMapState, worldView: true }, env)
  expect(overview.getAttribute('aria-label')).toBe('Quitter la vue')
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  overview.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(87, 0, 0, 0, 0, 0)
  sendState(sampleMapState, env)
  expect(overview.getAttribute('aria-label')).toBe('Vue large')
})

it('keeps the map canvas and hero focus when changing battle loss estimates', () => {
  sendState(sampleMapState, env)
  const command = env.runtime._vcmiMobileCommand
  const scene = root.querySelector('#mobile-scene')
  const center = root.querySelector('[data-ui="center"]')
  const preference = battleLossEstimates()
  center.focus()
  command.mockClear()
  try {
    setBattleLossEstimates(!preference)
    expect(battleLossEstimates()).toBe(!preference)
    expect(root.querySelector('#mobile-scene')).toBe(scene)
    expect(scene.getAttribute('aria-label')).toBe('Scène de jeu tactile')
    expect(document.activeElement).toBe(center)
    expect(command).not.toHaveBeenCalled()
  } finally {
    setBattleLossEstimates(preference)
  }
})

it('explains an empty town list before opening the first town on the map', () => {
  const command = env.runtime._vcmiMobileCommand
  const towns = () => root.querySelector('[data-ui="towns"]')
  const map = { ...sampleMapState, towns: undefined }
  sendState(map, env)
  command.mockClear()
  towns().click()
  expect(root.dataset.sheet).toBe('towns')
  expect(root.querySelector('.sheet-body').textContent).toBe(
    'Aucun élément disponible.',
  )
  expect(command).not.toHaveBeenCalled()
  root.querySelector('[data-ui="close-sheet"]').click()

  const [town] = sampleMapState.towns
  sendState({ ...map, towns: [town] }, env)
  towns().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(5, town.index, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()
})
