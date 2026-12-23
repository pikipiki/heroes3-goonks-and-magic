import { screen, within } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  selectionTitle,
  writeSelectionTitle,
} from '../../web/scenario-title.mjs'
import { mountLobby } from './lobby-choices-fixtures.mjs'

const mapField =
  '<label>Map<select id="mobile-map-select"><option value="0" translate="no">Old Map Game</option></select></label>'
const card = (name) => within(screen.getByRole('button', { name }))

it('separates the scenario name from the words that may be translated', () => {
  const save = { scenario: 'Old Map Game', name: 'goonk-auto' }
  expect(selectionTitle({ mode: 'lobby' }, undefined, 'Old Map Game')).toEqual({
    scenario: 'Old Map Game',
    detail: '',
  })
  expect(selectionTitle({ mode: 'lobby' }, { name: 'Dragon Pass' })).toEqual({
    scenario: 'Dragon Pass',
    detail: '',
  })
  expect(selectionTitle({ mode: 'load' }, save)).toEqual({
    scenario: 'Old Map Game',
    detail: ' · goonk-auto',
  })
  expect(selectionTitle({ mode: 'load' }, { name: 'Autosave' })).toEqual({
    scenario: '',
    detail: 'Autosave',
  })
  expect(selectionTitle({ mode: 'load' }, undefined, 'Autosave')).toEqual({
    scenario: '',
    detail: 'Autosave',
  })
  expect(selectionTitle({ mode: 'load' }, undefined)).toEqual({
    scenario: '',
    detail: '',
  })
  expect(
    selectionTitle({ mode: 'lobby', customMap: true }, save, 'Random map'),
  ).toEqual({ scenario: '', detail: 'Random map' })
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
  writeSelectionTitle(line, { scenario: '', detail: 'Autosave' })
  expect(line.textContent).toBe('Autosave')
  expect(screen.queryByText('Old Map Game')).toBeNull()
})

it('keeps the map name of the adventure card outside the translation', () => {
  const { update } = mountLobby(mapField)
  update({ mode: 'lobby', maps: [{ index: 0, name: 'Old Map Game' }] })
  const name = card(/Old Map Game/u).getByText('Old Map Game')
  expect(name.getAttribute('translate')).toBe('no')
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
