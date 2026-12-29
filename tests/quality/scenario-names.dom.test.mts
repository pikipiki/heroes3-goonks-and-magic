import { screen } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { savedGameTitle } from '../../web/scenario-title.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

it('separates the names chosen by a player from the words of the game', () => {
  const save = { scenario: 'Old Map Game', name: 'Castle' }

  expect(savedGameTitle(save)).toBe('Old Map Game · Castle')
  expect(savedGameTitle({ name: 'Autosave' })).toBe('Autosave')
  expect(savedGameTitle()).toBe('')
})

it('names an automatic save in the chosen language and no other save', () => {
  expect(savedGameTitle({ name: 'Autosave' })).toBe('Autosave')

  localeSession.language = 'fr'

  expect(savedGameTitle({ name: 'Autosave' })).toBe('Sauvegarde automatique')
  expect(savedGameTitle({ name: 'Autosave', scenario: 'Dragon Pass' })).toBe(
    'Dragon Pass · Sauvegarde automatique',
  )

  for (const name of ['autosave', 'Autosave 2', 'Castle'])
    expect(savedGameTitle({ name })).toBe(name)

  localeSession.language = 'en'
})

it('asks for a save or a scenario when nothing is selected', async () => {
  vi.useFakeTimers()

  const environment = installMobileEnv({ language: 'en' })

  await import('../../web/mobile.mjs')
  sendState({ mode: 'load', lobbyReady: true, maps: [] }, environment)

  expect(screen.getAllByText('Choose save').length).toBeGreaterThan(0)

  sendState({ mode: 'lobby', lobbyReady: true, maps: [] }, environment)

  expect(screen.getByText('Choose a scenario above to start.')).toBeTruthy()

  vi.clearAllTimers()
  vi.useRealTimers()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})
