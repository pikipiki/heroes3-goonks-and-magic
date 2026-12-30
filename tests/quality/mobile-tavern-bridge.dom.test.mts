import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileActions } from './battle-player-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mts'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
} from './mobile-fixtures.mjs'

let environment: ReturnType<typeof installMobileEnv>

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('provides a single tavern close action and restores the map controls on the native receipt', async () => {
  sendState(sampleMapState, environment)

  const nav = mobileActions()

  const moveButton = () =>
    within(nav).queryByRole('button', { name: /(?:Marcher|Move)$/u })

  expect(moveButton()).not.toBeNull()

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

  const tavern = screen
    .getByRole('heading', { name: 'Taverne' })
    .closest('.mobile-tavern')

  if (!(tavern instanceof HTMLElement)) {
    throw new Error('Expected the tavern panel')
  }

  expect(within(tavern).getByText(candidate.name)).toBeTruthy()
  expect(within(nav).queryByRole('button')).toBeNull()

  const player = playerControls(tavern)

  const closeActions = within(tavern).getAllByRole('button', {
    name: /^Fermer/u,
  })

  expect(closeActions).toHaveLength(1)

  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()

  if (closeActions[0] === undefined) {
    throw new Error('Expected fixture value')
  }

  await player.user.click(closeActions[0])

  expect(command).toHaveBeenCalledExactlyOnceWith(40, 0, 0, 0, 0, 0)
  expect(moveButton()).toBeNull()

  sendState(sampleMapState, environment)

  expect(tavern.isConnected).toBe(false)
  expect(screen.queryByRole('heading', { name: 'Taverne' })).toBeNull()
  expect(moveButton()).not.toBeNull()
})
