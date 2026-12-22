import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
let application

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  application = document.querySelector('#mobile-app')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it.each([
  { name: 'bulk transfer', expected: [58, 0, 1, 0, 0, 0] },
  { name: 'troop move', expected: [10, 0, 0, 1, 2, 0] },
])(
  'cancels the $name receipt timer when its panel closes',
  ({ name, expected }) => {
    const unit = { id: 1, name: 'Piquier', count: 8 }
    sendState(
      {
        mode: 'town',
        turn: true,
        armyTownId: 7,
        armies: [
          { id: 0, name: 'Garnison', slots: [unit] },
          { id: 1, name: 'Catherine', slots: [] },
        ],
      },
      environment,
    )
    application.querySelector('[data-ui="army"]').click()
    const panel = application.querySelector('.mobile-sheet')
    const command = environment.runtime._vcmiMobileCommand
    command.mockClear()
    if (name === 'bulk transfer') {
      panel.querySelectorAll('.army-transfer-all')[1].click()
    } else {
      panel.querySelector('[data-army="0"][data-slot="0"]').click()
      panel.querySelector('[data-army="1"][data-slot="2"]').click()
    }
    expect(command).toHaveBeenCalledExactlyOnceWith(...expected)
    expect(panel.getAttribute('aria-busy')).toBe('true')

    application.querySelector('[data-ui="close-sheet"]').click()
    vi.advanceTimersByTime(8000)
    expect(panel.hasAttribute('aria-busy')).toBe(false)
    expect(panel.querySelector('.army-panel')).toBeNull()
    expect(screen.queryByText('Déplacement non confirmé.')).toBeNull()
    expect(command).toHaveBeenCalledOnce()
  },
)

it.each([
  { name: 'bulk transfer', expected: [58, 0, 1, 0, 0, 0], position: 0 },
  { name: 'troop move', expected: [10, 0, 0, 1, 2, 0], position: 2 },
])(
  'clears the $name receipt timer when the native reply is synchronous',
  ({ name, expected, position }) => {
    const unit = { id: 1, name: 'Piquier', count: 8 }
    const state = {
      mode: 'town',
      turn: true,
      armyTownId: 7,
      armies: [
        { id: 0, name: 'Garnison', slots: [unit] },
        { id: 1, name: 'Catherine', slots: [] },
      ],
    }
    sendState(state, environment)
    application.querySelector('[data-ui="army"]').click()
    const panel = application.querySelector('.mobile-sheet')
    const command = environment.runtime._vcmiMobileCommand
    command.mockClear()
    const receipt = structuredClone(state)
    receipt.armies[0].slots[0] = null
    receipt.armies[1].slots = Array(position + 1).fill(null)
    receipt.armies[1].slots[position] = unit
    command.mockImplementationOnce(() => sendState(receipt, environment))

    if (name === 'bulk transfer') {
      panel.querySelectorAll('.army-transfer-all')[1].click()
    } else {
      panel.querySelector('[data-army="0"][data-slot="0"]').click()
      panel.querySelector('[data-army="1"][data-slot="2"]').click()
    }
    expect(command).toHaveBeenCalledExactlyOnceWith(...expected)
    expect(panel.hasAttribute('aria-busy')).toBe(false)
    expect(
      panel.querySelector(`[data-army="1"][data-slot="${position}"]`)
        .textContent,
    ).toContain('Piquier')

    vi.advanceTimersByTime(8000)
    expect(screen.queryByText('Déplacement non confirmé.')).toBeNull()
    application.querySelector('[data-ui="close-sheet"]').click()
  },
)
