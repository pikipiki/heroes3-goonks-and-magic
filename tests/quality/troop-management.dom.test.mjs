import { it, expect, vi, afterEach } from 'vitest'

vi.hoisted(() => {
  if (
    typeof HTMLImageElement !== 'undefined' &&
    !HTMLImageElement.prototype.decode
  ) {
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  }
})

import {
  troopActionCapabilities,
  createTroopActions,
} from '../../web/troop-actions.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const sampleHeroArmyState = {
  mode: 'hero',
  turn: true,
  armies: [
    {
      id: 10,
      name: 'Orrin',
      needsLastStack: true,
      slots: [
        { id: 1, name: 'Pikeman & <1>', count: 5 },
        { id: 2, name: 'Archer', count: 3 },
      ],
    },
  ],
  troopDeployment: {
    heroId: 10,
    troops: [{ slot: 0, maximum: 4 }],
    targets: [{ direction: 0, available: true }],
  },
}

it('evaluates troop action capabilities and handles leave, dismiss and timeout flows', () => {
  vi.useFakeTimers()
  const baseState = sampleHeroArmyState
  expect(troopActionCapabilities(baseState, 10, 0)).toMatchObject({
    dismiss: true,
    leave: true,
  })
  expect(
    troopActionCapabilities({ ...baseState, turn: false }, 10, 0),
  ).toMatchObject({ dismiss: false, leave: false })

  const root = document.createElement('div')
  const opener = document.createElement('button')
  document.body.append(root, opener)
  opener.focus()
  const commands = []
  const leftSlots = []
  const openPanelsAtDeployment = []
  const actions = createTroopActions({
    root,
    command: (...args) => commands.push(args),
    onLeave: (slot) => {
      leftSlots.push(slot)
      openPanelsAtDeployment.push(
        root.querySelectorAll('.troop-actions-page').length,
      )
    },
  })

  actions.update(baseState)
  actions.show(10, 9)
  actions.show(10, 0)
  const panel = root.querySelector('.troop-actions-page')
  expect(panel.isConnected).toBe(true)

  panel.querySelector('[data-troop-action="leave"]').click()
  expect(leftSlots).toEqual([0])
  expect(panel.isConnected).toBe(false)
  expect(openPanelsAtDeployment).toEqual([0])
  expect(document.activeElement).toBe(opener)

  localeSession.language = 'fr'
  actions.show(10, 0)
  panel.querySelector('[data-troop-action="dismiss"]').click()
  panel.querySelector('[data-troop-action="back"]').click()
  panel.querySelector('[data-troop-action="dismiss"]').click()
  panel.querySelector('[data-troop-action="confirm"]').click()
  expect(commands).toEqual([[113, 10, 0, 1, 5]])

  vi.advanceTimersByTime(5000)
  expect(panel.querySelector('[role=status]').textContent).toContain(
    'Renvoi non confirmé',
  )
  panel.querySelector('[data-troop-action="back"]').click()
  panel.querySelector('[data-troop-action="back"]').click()
  expect(panel.isConnected).toBe(false)

  localeSession.language = 'en'
  const makeLastStack = (count) => ({
    mode: 'town',
    turn: true,
    armies: [
      {
        id: 10,
        name: 'Orrin',
        needsLastStack: true,
        slots: [{ id: 1, name: 'Pikeman', count }],
      },
    ],
  })
  actions.update(makeLastStack(1))
  actions.show(10, 0)
  expect(panel.textContent).toContain('keep their last creature')
  expect(panel.textContent).toContain('Close the town')
  actions.update(makeLastStack(3))
  expect(panel.isConnected).toBe(false)
  actions.show(10, 0)
  expect(panel.textContent).toContain('Split this stack first')
  actions.update({ ...makeLastStack(1), turn: false })
  expect(panel.isConnected).toBe(false)
})
