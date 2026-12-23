import { screen, within } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import {
  selectionTitle,
  writeSelectionTitle,
} from '../../web/scenario-title.mjs'
import { mountLobby } from './lobby-choices-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

const mapField =
  '<label>Map<select id="mobile-map-select"><option value="0" translate="no">Old Map Game</option></select></label>'
const card = (name) => within(screen.getByRole('button', { name }))

it('separates the names chosen by a player from the words of the game', () => {
  const save = { scenario: 'Old Map Game', name: 'Castle' }
  expect(selectionTitle({ mode: 'lobby' }, undefined, 'Old Map Game')).toEqual({
    scenario: 'Old Map Game',
    detail: '',
  })
  expect(selectionTitle({ mode: 'lobby' }, { name: 'Dragon Pass' })).toEqual({
    scenario: 'Dragon Pass',
    detail: '',
  })
  expect(selectionTitle({ mode: 'load' }, save)).toEqual({
    scenario: 'Old Map Game · Castle',
    detail: '',
  })
  expect(selectionTitle({ mode: 'load' }, { name: 'Autosave' })).toEqual({
    scenario: 'Autosave',
    detail: '',
  })
  expect(selectionTitle({ mode: 'load' }, undefined, 'Autosave')).toEqual({
    scenario: 'Autosave',
    detail: '',
  })
  expect(selectionTitle({ mode: 'load' }, undefined)).toEqual({
    scenario: '',
    detail: '',
  })
  expect(
    selectionTitle({ mode: 'lobby', customMap: true }, save, 'Random map'),
  ).toEqual({ scenario: '', detail: 'Random map' })
})

it('names an automatic save in the chosen language and no other save', () => {
  const saveTitle = (save) => selectionTitle({ mode: 'load' }, save).scenario
  expect(saveTitle({ name: 'Autosave' })).toBe('Autosave')
  localeSession.language = 'fr'
  expect(saveTitle({ name: 'Autosave' })).toBe('Sauvegarde automatique')
  expect(saveTitle({ name: 'Autosave', scenario: 'Dragon Pass' })).toBe(
    'Dragon Pass · Sauvegarde automatique',
  )
  expect(selectionTitle({ mode: 'load' }, undefined, 'Autosave').scenario).toBe(
    'Sauvegarde automatique',
  )
  for (const name of ['autosave', 'Autosave 2', 'Castle'])
    expect(saveTitle({ name })).toBe(name)
  localeSession.language = 'en'
})

it('protects only the scenario name inside a sentence', () => {
  const line = document.createElement('p')
  document.body.append(line)
  writeSelectionTitle(
    line,
    { scenario: 'Old Map Game', detail: '' },
    ' · Ready to play',
  )
  expect(line.textContent).toBe('Old Map Game · Ready to play')
  expect(screen.getByText('Old Map Game').getAttribute('translate')).toBe('no')
  expect(line.getAttribute('translate')).toBeNull()
  writeSelectionTitle(line, { scenario: '', detail: 'Random map' })
  expect(line.textContent).toBe('Random map')
  expect(screen.queryByText('Old Map Game')).toBeNull()
})

it('keeps the map name of the adventure card outside the translation', () => {
  const { update } = mountLobby(mapField)
  update({ mode: 'lobby', maps: [{ index: 0, name: 'Old Map Game' }] })
  const name = card(/Old Map Game/u).getByText('Old Map Game')
  expect(name.getAttribute('translate')).toBe('no')
})

it('keeps its own label translatable when a save has the same name', () => {
  const { update } = mountLobby(mapField)
  update({ mode: 'load', maps: [{ index: 0, name: 'Saved adventure' }] })
  const names = card(/Saved adventure/u)
    .getAllByText('Saved adventure')
    .map((node) => node.getAttribute('translate'))
  expect(names).toEqual([null, 'no'])
})

it('names the loaded save even when the list does not contain it', () => {
  const { update } = mountLobby(
    '<label>Map<select id="mobile-map-select"></select></label>',
  )
  update({ mode: 'load', maps: [], selectedMap: 'Autosave' })
  expect(card(/Saved adventure/u).getByText('Autosave')).toBeTruthy()
  update({ mode: 'load', maps: [], selectedMap: '' })
  expect(card(/Saved adventure/u).getByText('Choose save')).toBeTruthy()
  update({ mode: 'lobby', maps: [] })
  expect(card(/Selected scenario/u).getByText('Choose a scenario')).toBeTruthy()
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
