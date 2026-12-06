import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
} from './mobile-fixtures.mjs'

let environment
let app

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  app = document.querySelector('#mobile-app')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('provides a single tavern close action and restores the map controls on the native receipt', () => {
  sendState(sampleMapState, environment)
  const nav = app.querySelector('.mobile-nav')
  expect(nav.querySelector('[data-ui="move"]')).not.toBeNull()
  const candidate = { id: 8, name: 'Orrin', className: 'Knight', level: 2 }
  sendState(
    {
      mode: 'dialog',
      dialogKind: 'tavern',
      turn: true,
      tavern: { cost: 2500, canRecruit: true },
      tavernHeroes: { 0: candidate },
    },
    environment,
  )
  const tavern = app.querySelector('.mobile-tavern')
  expect(tavern.hidden).toBe(false)
  expect(tavern.querySelector('.tavern-hero').textContent).toContain(
    candidate.name,
  )
  expect(nav.querySelector('button')).toBeNull()
  const closeActions = tavern.querySelectorAll('[data-tavern-close]')
  expect(closeActions).toHaveLength(1)
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  closeActions[0].click()
  expect(command).toHaveBeenCalledExactlyOnceWith(40, 0, 0, 0, 0, 0)
  expect(nav.querySelector('[data-ui="move"]')).toBeNull()

  sendState(sampleMapState, environment)
  expect(tavern.isConnected).toBe(false)
  expect(app.querySelector('.mobile-tavern')).toBeNull()
  expect(nav.querySelector('[data-ui="move"]')).not.toBeNull()
})
