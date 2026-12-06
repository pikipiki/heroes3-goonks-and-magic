import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import {
  battleOneClick,
  setBattleOneClick,
} from '../../web/battle-preferences.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
let app

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  app = document.querySelector('#mobile-app')
  app.querySelector('#mobile-scene').setPointerCapture = vi.fn()
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('waits for the round before previewing movement without the roster', () => {
  const previousPreference = battleOneClick()
  setBattleOneClick(false)
  try {
    vi.advanceTimersByTime(600)
    const cell = {
      x: 234,
      y: 280,
      hex: 23,
      reachable: true,
      actionLabel: 'Move',
    }
    const battle = buildRichBattleState({
      round: undefined,
      battleUnits: undefined,
      battleCells: [cell],
    })
    const surface = openBattleSurface(environment, app, 'landscape', battle)
    const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
      environment.runtime
    expect(app.querySelector('.battle-selection').textContent).toContain(
      'Tour 1',
    )

    tapBattleCell(environment, surface, cell)
    expect(pointer).not.toHaveBeenCalled()
    expect(command).not.toHaveBeenCalled()

    sendState({ ...battle, round: 7 }, environment)
    expect(app.querySelector('.battle-selection').textContent).toContain(
      'Tour 7',
    )
    tapBattleCell(environment, surface, cell)
    expect(pointer).toHaveBeenCalledExactlyOnceWith(cell.x, cell.y, 0)
    expect(app.querySelector('.battle-precision').hidden).toBe(false)
    app.querySelector('[data-ui="battle-action"]').click()
    expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, cell.hex, 0, 0, 0)
  } finally {
    setBattleOneClick(previousPreference)
  }
})

it('leaves the portrait follow camera passive during the native animation', () => {
  const battle = buildRichBattleState({ battleCamera: { active: true } })
  openBattleSurface(environment, app, 'portrait', battle)
  const scene = app.querySelector('#mobile-scene')
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime
  scene.setPointerCapture.mockClear()
  const touch = new MouseEvent('pointerdown', {
    bubbles: true,
    clientX: 120,
    clientY: 210,
  })
  Object.defineProperty(touch, 'pointerId', { value: 10 })
  scene.dispatchEvent(touch)
  expect(scene.setPointerCapture).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()

  sendState({ ...battle, battleCamera: { active: false } }, environment)
  scene.dispatchEvent(touch)
  expect(scene.setPointerCapture).toHaveBeenCalledExactlyOnceWith(10)
  const cancel = new Event('pointercancel')
  Object.defineProperty(cancel, 'pointerId', { value: 10 })
  scene.dispatchEvent(cancel)
  expect(pointer).not.toHaveBeenCalled()
})
