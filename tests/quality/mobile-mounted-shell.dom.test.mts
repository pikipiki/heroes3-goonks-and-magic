import { screen, userEvent } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mts'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import {
  announceInstallNotice,
  installMobileEnv,
  sampleMapState,
  sendState,
} from './mobile-fixtures.mts'

import type { BrowserEnvironment } from './mobile-fixtures.mts'
import type { ControlName } from './mobile-user-fixtures.types.mts'

let environment: BrowserEnvironment
let user: ReturnType<typeof userEvent.setup>

beforeAll(async (): Promise<void> => {
  vi.useFakeTimers()
  user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  environment = installMobileEnv({ language: 'en' })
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

const button: (name: ControlName) => HTMLElement | null = (name) =>
  screen.queryByRole('button', { name })

it('offers multiplayer only while a way to play it is available', async (): Promise<void> => {
  vi.stubGlobal('goonkOnlineConfigured', false)
  vi.stubGlobal('goonkHostedAlerts', undefined)
  sendState({ mode: 'menu' }, environment)
  await vi.waitFor(() => expect(button('Multiplayer')).toBeNull())

  vi.stubGlobal('goonkOnlineConfigured', true)
  sendState({ mode: 'menu' }, environment)
  await user.click(await screen.findByRole('button', { name: 'Multiplayer' }))

  expect(button('Host device')).toBeTruthy()
  expect(button('Dedicated server')).toBeNull()

  vi.stubGlobal('goonkOnlineConfigured', false)
  vi.stubGlobal('goonkHostedAlerts', {})
  sendState({ mode: 'menu' }, environment)

  expect(
    await screen.findByRole('button', { name: 'Dedicated server' }),
  ).toBeTruthy()

  await user.click(required(button('Back'), 'multiplayer back button'))
  await user.click(required(button('Multiplayer'), 'multiplayer button'))

  expect(button('Host device')).toBeNull()
  expect(button('Dedicated server')).toBeTruthy()
})

it('keeps an update notice on screen until another message replaces it', () => {
  sendState(sampleMapState, environment)
  announceInstallNotice('Update')
  vi.advanceTimersByTime(60_000)

  expect(screen.getByText('Update')).toBeTruthy()

  announceInstallNotice('Ready')

  expect(screen.queryByText('Update')).toBeNull()
})

it('names an unnamed target without printing a missing value', async (): Promise<void> => {
  const battle = buildRichBattleState()
  const unnamed = battle.battleUnits.map((unit) => ({
    ...unit,
    name: undefined,
  }))
  const root = screen.getByLabelText('Heroes Goonk tactile')

  openBattleSurface(environment, root, 'landscape', {
    ...battle,
    battleUnits: unnamed,
  })
  await user.click(
    required(
      screen.getAllByRole('button', { name: 'More actions' }).at(-1),
      'battle actions button',
    ),
  )
  await user.click(screen.getByRole('menuitem', { name: /Targets/u }))

  const confirm = button(/^Attack/u)

  if (confirm === null) {
    throw new Error('Missing battle confirmation button')
  }

  expect(confirm.textContent).toContain('Attack · 1.')
  expect(confirm.textContent).not.toContain('undefined')
})
