import { mountPreparedFixture } from './native-material-fixtures.mts'
import { screen, userEvent } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import { mountScenarioFilters } from '../../web/scenario-filters.mjs'
import { createUIElement } from '../../web/ui/material-components.mjs'

import type { ScenarioFilterRowsFixture } from './scenario-filter-rows.types.mts'

afterEach(() => document.body.replaceChildren())

function mountRows(names: readonly string[]): ScenarioFilterRowsFixture {
  const root = document.createElement('section')
  const label = document.createElement('label')
  const search = document.createElement('input')

  search.type = 'search'
  label.append(search)

  const list = document.createElement('div')

  list.className = 'lobby-picker-grid'
  root.append(label, list)
  document.body.append(root)

  const filters = mountScenarioFilters(root)

  const update: ScenarioFilterRowsFixture['update'] = (labels) => {
    const rows = labels.map((name) => {
      const row = createUIElement('button')

      mountPreparedFixture(row, `<span>${name}</span>`)

      return { row, name }
    })

    list.replaceChildren(...rows.map(({ row }) => row))
    filters.update(rows)

    return rows
  }

  return { search, list, update, rows: update(names) }
}

const order = (list: HTMLElement): (string | null)[] =>
  [...list.children].map((row) => row.textContent)

it('returns retained native rows to their place after a search', async () => {
  const { search, list, rows } = mountRows(['Alpha', 'Beta', 'Gamma', 'Delta'])

  await userEvent.type(search, 'ta')

  expect(order(list)).toEqual(['Beta', 'Delta'])

  await userEvent.clear(search)

  expect(order(list)).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta'])
  expect([...list.children]).toEqual(rows.map(({ row }) => row))
})

it('forgets the rows of an older catalogue', async () => {
  const { search, update } = mountRows(['Alpha', 'Beta'])

  await userEvent.type(search, 'beta')
  update(['Alpha', 'Betamax'])

  expect(screen.queryByRole('button', { name: 'Beta' })).toBeNull()

  await userEvent.clear(search)

  expect(screen.getByRole('button', { name: 'Alpha' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Betamax' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Beta' })).toBeNull()
})

it('shows and clears the empty notice as a search stops matching', async () => {
  const { search } = mountRows(['Alpha', 'Beta'])

  await userEvent.type(search, 'zz')

  expect(screen.getByText('No maps match your filters.')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Alpha' })).toBeNull()

  await userEvent.clear(search)

  expect(screen.queryByText('No maps match your filters.')).toBeNull()
  expect(screen.getByRole('button', { name: 'Alpha' })).toBeTruthy()
})
