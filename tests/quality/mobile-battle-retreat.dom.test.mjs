import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('waits for spell cancellation and permission before retreating', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const battle = buildRichBattleState({
    spellTargeting: true,
    selectedSpell: 'Fire Wall',
    canRetreat: true,
  })
  openBattleSurface(environment, root, 'landscape', battle)
  const command = environment.runtime._vcmiMobileCommand
  const retreat = () => root.querySelector('[data-ui="battle-retreat"]')
  expect(retreat().disabled).toBe(false)
  retreat().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 2, 0, 0, 0, 0)

  sendState(battle, environment)
  expect(retreat().disabled).toBe(true)
  retreat().click()
  const cancelled = { ...battle, spellTargeting: false }
  sendState({ ...cancelled, canRetreat: false }, environment)
  expect(command).toHaveBeenCalledTimes(1)

  sendState(cancelled, environment)
  expect(command.mock.calls).toEqual([
    [14, 2, 0, 0, 0, 0],
    [38, 0, 0, 0, 0, 0],
  ])
  sendState({ mode: 'map', turn: false }, environment)
  expect(command).toHaveBeenCalledTimes(2)
})
