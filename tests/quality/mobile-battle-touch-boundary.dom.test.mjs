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

it('keeps native border controls outside the spell targeting area', () => {
  const battle = buildRichBattleState()
  const surface = openBattleSurface(environment, app, 'landscape', battle)
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime
  const border = { x: 25, y: 200 }

  tapBattleCell(environment, surface, border)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(border.x, border.y, 1)
  expect(command).not.toHaveBeenCalled()
  pointer.mockClear()

  sendState(
    { ...battle, spellTargeting: true, selectedSpell: 'Shield' },
    environment,
  )
  tapBattleCell(environment, surface, border)
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
  expect(
    app.querySelector('[data-ui="battle-magic"]').getAttribute('aria-label'),
  ).toBe('Cancel selected spell')
})

it('does not send a hex selection while the enemy turn is playing', () => {
  const battle = buildRichBattleState({ turn: false, canAct: false })
  const surface = openBattleSurface(environment, app, 'landscape', battle)
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime
  tapBattleCell(environment, surface, battle.battleCells[0])
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
  expect(app.querySelector('[data-ui="wait"]').disabled).toBe(true)
})

it('explains direct movement, the exhausted magic turn and the selected enemy in English', () => {
  const previousPreference = battleOneClick()
  setBattleOneClick(true)
  try {
    const battle = buildRichBattleState({ heroSpellCastLimitReached: true })
    openBattleSurface(environment, app, 'landscape', battle)
    expect(app.querySelector('.scene-hint').textContent).toBe(
      'Tap a reachable hex to move your troop there.',
    )
    expect(app.querySelector('.battle-selection').textContent).toContain(
      'Hero magic returns next round.',
    )

    const enemy = { ...battle.battleUnits[1], name: 'Goblin' }
    sendState({ ...battle, targetUnit: enemy }, environment)
    expect(app.querySelector('.scene-hint').textContent).toBe(
      'Goblin × 15 — Confirm your action.',
    )
    expect(environment.runtime._vcmiMobileCommand).not.toHaveBeenCalled()
  } finally {
    setBattleOneClick(previousPreference)
  }
})
