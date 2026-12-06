import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
let mobile

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'fr' })
  await import('../../web/mobile.mjs')
  mobile = document.querySelector('#mobile-app')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('opens garrison troop management and makes inspection a separate native command', () => {
  const command = environment.runtime._vcmiMobileCommand
  const town = {
    mode: 'town',
    turn: true,
    armyTownId: 7,
    armies: [
      {
        id: 8,
        name: 'Garnison',
        slots: [{ id: 0, name: 'Piquier', count: 8, canDismiss: true }],
      },
    ],
  }
  sendState(town, environment)
  mobile.querySelector('[data-ui=army]').click()
  const drawer = mobile.querySelector('.sheet-body .army-panel')
  const more = drawer.querySelector('.ui-overflow-trigger')
  command.mockClear()

  expect(more.disabled).toBe(true)
  drawer.querySelector('[data-army="8"][data-slot="0"]').click()
  expect(more.disabled).toBe(false)
  more.click()
  const menuAction = (label) =>
    [...drawer.querySelectorAll('button')].find(
      (button) => button.textContent === label,
    )
  menuAction('Gérer').click()
  const management = mobile.querySelector('.troop-actions-page')
  expect(management.querySelector('h3').textContent).toBe('Piquier × 8')
  expect(management.querySelector('[data-troop-action=leave]').disabled).toBe(
    true,
  )
  expect(management.textContent).toContain('Ferme le château')
  expect(command).not.toHaveBeenCalled()
  management.querySelector('[data-troop-action=back]').click()
  expect(management.isConnected).toBe(false)

  if (more.getAttribute('aria-expanded') !== 'true') more.click()
  menuAction('Fiche').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 8, 0, 0, 0, 0)
})
