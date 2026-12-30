import { screen } from 'storybook/test'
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
import { playerControls, statusMatching } from './mobile-user-fixtures.mjs'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mts'

const troopDialogs = (): HTMLElement[] => screen.queryAllByRole('dialog')

const defaultLanguage = localeSession.language

afterEach(() => {
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
  vi.restoreAllMocks()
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

it('evaluates troop action capabilities and handles leave, dismiss and timeout flows', async () => {
  const limits = controlNetworkLimits()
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

  const commands: Array<[action: number, ...values: number[]]> = []
  const leftSlots: Array<number> = []
  const openPanelsAtDeployment: Array<number> = []
  const actions = createTroopActions({
    root,
    command: (...args) => commands.push(args),
    onLeave: (slot) => {
      leftSlots.push(slot)
      openPanelsAtDeployment.push(troopDialogs().length)
    },
  })

  actions.update(baseState)
  actions.show(10, 9)
  actions.show(10, 0)

  const [panel] = troopDialogs()

  if (panel === undefined) {
    throw new Error('Missing dialog panel')
  }

  const player = playerControls(panel)

  expect(panel.isConnected).toBe(true)

  await player.press(/^Leave on the map/u)

  expect(leftSlots).toEqual([0])
  expect(panel.isConnected).toBe(false)
  expect(openPanelsAtDeployment).toEqual([0])
  expect(document.activeElement).toBe(opener)

  localeSession.language = 'fr'
  actions.show(10, 0)
  await player.press(/^Renvoyer/u)
  await player.press('Annuler')
  await player.press(/^Renvoyer/u)
  await player.press('Renvoyer définitivement')

  expect(commands).toEqual([[113, 10, 0, 1, 5]])

  await passLimits(limits)

  const status = statusMatching(panel, /./u)

  if (status === undefined) {
    throw new Error('Missing status message')
  }

  expect(status.textContent).toContain('Renvoi non confirmé')

  await player.press('Annuler')
  await player.press('Fermer')

  expect(panel.isConnected).toBe(false)

  localeSession.language = 'en'

  const makeLastStack = (count: number) => ({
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
