import { screen, userEvent } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  announceInstallNotice,
  installMobileEnv,
  sampleMapState,
  sendState,
} from './mobile-fixtures.mjs'

let environment
let user

beforeAll(async () => {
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

const button = (name) => screen.queryByRole('button', { name })

it('offers multiplayer only while a way to play it is available', async () => {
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

  await user.click(button('Back'))
  await user.click(button('Multiplayer'))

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

it('names an unnamed target without printing a missing value', async () => {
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
    screen.getAllByRole('button', { name: 'More actions' }).at(-1),
  )
  await user.click(screen.getByRole('menuitem', { name: /Targets/u }))

  const confirm = button(/^Attack/u)

  expect(confirm.textContent).toContain('Attack · 1.')
  expect(confirm.textContent).not.toContain('undefined')
})
