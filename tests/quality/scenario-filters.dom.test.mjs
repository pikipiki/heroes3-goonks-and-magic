import { screen, userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { mountScenarioFilters } from '../../web/scenario-filters.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { chooseOption, readOptions } from './mobile-user-fixtures.mts'

afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const filterToggle = () =>
  screen.queryByRole('button', { name: /^(?:Filters|Filtres)/u })

const resetButton = () =>
  screen.queryByRole('button', { name: /^(?:Reset|Réinitialiser)$/u })

const searchField = () => screen.getByRole('searchbox')

const mapCount = () => screen.getByRole('status').textContent

const field = (name) => screen.getByRole('combobox', { name })

const visibleNames = () =>
  screen.queryAllByRole('listitem').map((row) => row.textContent)

async function openFilters() {
  if (filterToggle().getAttribute('aria-expanded') !== 'true')
    await userEvent.click(filterToggle())
}

async function filterOptions(name) {
  await openFilters()

  return readOptions(field(name))
}

async function choose(name, option) {
  await openFilters()
  await chooseOption(field(name), option)
}

function mountPicker(options) {
  const root = document.createElement('section')

  root.innerHTML =
    '<label><input type="search"></label><ul class="lobby-picker-grid"></ul>'
  document.body.append(root)

  return { root, filters: mountScenarioFilters(root, options) }
}

function entry(root, name, map, showComposition) {
  const row = document.createElement('li')

  row.innerHTML = `<span class="lobby-choice-name">${name}</span>`
  within(root).getByRole('list').append(row)

  return { row, name, map, showComposition }
}

function mountCatalog() {
  const picker = mountPicker()
  const { root } = picker
  const compositions = []
  const entries = [
    entry(
      root,
      'Île Étoilée',
      {
        width: 72,
        height: 72,
        players: 4,
        humanCounts: [1, 2],
        castleChoices: 2,
      },
      (count) => compositions.push(count),
    ),
    entry(root, 'Grand Désert', {
      width: 36,
      height: 36,
      players: 2,
      humans: 1,
      castleChoices: 0,
    }),
    entry(root, 'Oddity', { width: 40, height: 50, players: 3 }),
    entry(root, 'Unknown', undefined),
    entry(root, 'Huge', {
      width: 252,
      height: 252,
      players: 8,
      humans: 'two',
      castleChoices: -1,
    }),
  ]

  picker.filters.update(entries)

  return { ...picker, compositions }
}

it('closes the empty notice while loading and restores it when loading finishes', () => {
  const { filters } = mountPicker()
  const emptyLabel = 'No maps match your filters.'

  filters.update([])

  expect(screen.getByText(emptyLabel)).toBeTruthy()

  filters.setCatalogueLoading(true)

  expect(screen.queryByText(emptyLabel)).toBeNull()

  filters.setCatalogueLoading(false)

  expect(screen.getByText(emptyLabel)).toBeTruthy()
})

it('restores matching maps through the native reset action', async () => {
  const { root, filters } = mountPicker({ nativeResetClick: true })

  filters.update([entry(root, 'Island', { width: 36, height: 36 })])
  await userEvent.type(searchField(), 'absent')

  expect(screen.getByText('No maps match your filters.')).toBeTruthy()

  await userEvent.click(screen.getByRole('button', { name: 'Reset' }))

  expect(visibleNames()).toEqual(['Island'])
  expect(screen.queryByText('No maps match your filters.')).toBeNull()
})

it('builds sorted filter options for the scenario catalogue', async () => {
  const { filters, compositions } = mountCatalog()

  expect(mapCount()).toBe('5 maps')
  expect(filterToggle().textContent).toBe('Filters')
  expect(resetButton()).toBeNull()
  expect(screen.queryByText('No maps match your filters.')).toBeNull()
  expect(compositions).toEqual([1])
  expect(filters.compositionFiltered).toBe(false)
  expect(await filterOptions('Size')).toEqual(['Any', 'S', 'M', 'G', '40 × 50'])
  expect(await filterOptions('Players')).toEqual(['Any', '2', '3', '4', '8'])
  expect(await filterOptions('Humans')).toEqual(['Any', '1', '2'])
  expect(await filterOptions('Computers')).toEqual(['Any', '1', '2', '3'])
  expect(await filterOptions('Faction')).toEqual(['Any', 'Choice', 'Fixed'])
  expect(compositions).toEqual([1])
})

it('filters maps by search text and resets every filter', async () => {
  const { filters } = mountCatalog()

  await userEvent.type(searchField(), '  ile ')

  expect(visibleNames()).toEqual(['Île Étoilée'])
  expect(mapCount()).toBe('1 map')

  const reset = resetButton()

  expect(reset).not.toBeNull()

  await choose('Faction', 'Fixed')

  expect(visibleNames()).toEqual([])

  await userEvent.clear(searchField())

  expect(resetButton()).toBe(reset)
  expect(visibleNames()).toEqual(['Grand Désert'])

  const focus = vi.spyOn(filterToggle(), 'focus')

  await userEvent.click(reset)

  expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  expect(visibleNames()).toHaveLength(5)
  expect(resetButton()).toBeNull()

  await choose('Faction', 'Fixed')

  expect(resetButton()).not.toBeNull()
  expect(resetButton()).not.toBe(reset)

  filters.reset()

  expect(field('Faction').textContent).toBe('Any')
})

it('filters maps by size, players, humans, computers and faction', async () => {
  const { filters, compositions } = mountCatalog()

  await choose('Size', 'S')

  expect(visibleNames()).toEqual(['Grand Désert'])
  expect(filterToggle().textContent).toBe('Filters (1)')

  await choose('Size', 'Any')
  await choose('Players', '3')

  expect(visibleNames()).toEqual(['Oddity'])

  await choose('Players', 'Any')
  await choose('Humans', '2')

  expect(filters.compositionFiltered).toBe(true)
  expect(visibleNames()).toEqual(['Île Étoilée'])
  expect(compositions.at(-1)).toBe(2)
  expect(filters.matchingHumans({ players: 4, humanCounts: [1, 2] })).toBe(2)

  await choose('Humans', 'Any')
  await choose('Computers', '1')

  expect(visibleNames()).toEqual(['Grand Désert'])

  await choose('Computers', '2')

  expect(visibleNames()).toEqual(['Île Étoilée'])
  expect(compositions.at(-1)).toBe(2)

  await choose('Computers', 'Any')
  await choose('Faction', 'Fixed')

  expect(visibleNames()).toEqual(['Grand Désert'])

  await choose('Faction', 'Choice')

  expect(visibleNames()).toEqual(['Île Étoilée'])

  await choose('Players', '2')

  expect(visibleNames()).toEqual([])

  const notice = screen.getByText('No maps match your filters.')

  expect(mapCount()).toBe('0 maps')

  await choose('Players', 'Any')

  expect(screen.queryByText('No maps match your filters.')).toBeNull()
  expect(notice.isConnected).toBe(false)
})

it('keeps a still valid selection, translates labels and disables the panel', async () => {
  const { root, filters } = mountPicker()
  const maps = [
    entry(root, 'One', { width: 36, height: 36, players: 2, humans: 1 }),
    entry(root, 'Two', { width: 72, height: 72, players: 4, humans: 2 }),
  ]

  filters.update(maps)
  await choose('Players', '4')

  const [nativePlayers] = screen.getAllByDisplayValue('4')

  expect(nativePlayers).toBeInstanceOf(HTMLSelectElement)

  const { options } = nativePlayers.dataset

  filters.update(maps)

  expect(nativePlayers.dataset.options).toBe(options)
  expect(field('Players').textContent).toBe('4')

  const extra = entry(root, 'Three', {
    width: 36,
    height: 36,
    players: 6,
    humans: 1,
  })

  filters.update([...maps, extra])

  expect(await filterOptions('Players')).toEqual(['Any', '2', '4', '6'])
  expect(field('Players').textContent).toBe('4')

  extra.row.remove()
  filters.update(maps.slice(0, 1), { french: true })

  expect(field('Joueurs').textContent).toBe('Indifférent')
  expect(field('Taille')).toBeTruthy()
  expect((await filterOptions('Faction'))[1]).toBe('Au choix')
  expect(mapCount()).toBe('1 carte')

  await userEvent.type(searchField(), 'Introuvable')

  expect(
    screen.getByText('Aucune carte ne correspond à ces filtres.'),
  ).toBeTruthy()

  filters.clear()

  expect(resetButton()).toBeNull()

  filters.update(maps, { french: true })

  expect(mapCount()).toBe('2 cartes')

  await choose('Taille', 'M')

  expect(resetButton().textContent).toBe('Réinitialiser')
  expect(filterToggle().textContent).toBe('Filtres (1)')

  const toggle = filterToggle()
  const reset = resetButton()

  expect(toggle.getAttribute('aria-expanded')).toBe('true')

  await userEvent.type(searchField(), 'two')
  filters.update(maps, { enabled: false })

  expect(filterToggle()).toBeNull()
  expect(screen.queryByRole('status')).toBeNull()
  expect(searchField().value).toBe('')
  expect(resetButton()).toBeNull()

  filters.clear()

  expect(visibleNames()).toEqual(['One', 'Two'])

  filters.update(maps)

  expect(filterToggle()).not.toBe(toggle)
  expect(filterToggle().getAttribute('aria-expanded')).toBe('false')

  await openFilters()

  expect(field('Size').textContent).toBe('Any')

  await choose('Size', 'M')
  await userEvent.click(reset)

  expect(visibleNames()).toEqual(['Two'])
})

it('keeps the scenario panel detached while opening a non-map picker first', async () => {
  const { root, filters } = mountPicker()
  const choices = [entry(root, 'Castle')]

  expect(filterToggle()).toBeNull()

  filters.update(choices, { enabled: false })

  expect(filterToggle()).toBeNull()
  expect(screen.queryByRole('status')).toBeNull()
  expect(visibleNames()).toEqual(['Castle'])

  await userEvent.type(searchField(), 'Missing')

  expect(screen.getByText('No matching choices.')).toBeTruthy()
})

it('leaves a map without a player count out of the computer filter', async () => {
  const { root, filters } = mountPicker()

  filters.update([
    entry(root, 'Unknown', { width: 36, height: 36, humans: 1 }),
    entry(root, 'Known', { width: 36, height: 36, players: 4, humans: 1 }),
  ])

  expect(await filterOptions('Players')).toEqual(['Any', '4'])
  expect(await filterOptions('Computers')).toEqual(['Any', '3'])

  await choose('Computers', '3')

  expect(visibleNames()).toEqual(['Known'])
})
