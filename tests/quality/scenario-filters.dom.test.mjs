import { afterEach, expect, it, vi } from 'vitest'
import { mountScenarioFilters } from '../../web/scenario-filters.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

function mountPicker() {
  const root = document.createElement('section')
  root.innerHTML =
    '<label><input type="search"></label><ul class="lobby-picker-grid"></ul>'
  document.body.append(root)
  const filters = mountScenarioFilters(root)
  const field = (name) => root.querySelector(`[data-filter=${name}]`)
  const choose = (name, value) => {
    field(name).value = String(value)
    field(name).dispatchEvent(new Event('change', { bubbles: true }))
  }
  return { root, filters, field, choose }
}

function entry(root, name, map, showComposition) {
  const row = document.createElement('li')
  row.innerHTML = `<span class="lobby-choice-name">${name}</span>`
  root.querySelector('ul').append(row)
  return { row, name, map, showComposition }
}

const values = (select) => [...select.options].map((option) => option.value)
const visibleNames = (root) =>
  [...root.querySelectorAll('li')]
    .filter((row) => !row.hidden)
    .map((row) => row.textContent)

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

it('builds sorted filter options for the scenario catalogue', () => {
  const { root, filters, field, compositions } = mountCatalog()
  expect(values(field('size'))).toEqual(['', 'S', 'M', 'G', '40 × 50'])
  expect(values(field('players'))).toEqual(['', '2', '3', '4', '8'])
  expect(values(field('humans'))).toEqual(['', '1', '2'])
  expect(values(field('computers'))).toEqual(['', '1', '2', '3'])
  expect(values(field('faction'))).toEqual(['', 'choice', 'fixed'])
  expect(field('size').previousElementSibling.textContent).toBe('Size')
  expect(root.querySelector('[role=status]').textContent).toBe('5 maps')
  expect(root.querySelector('[data-ui-accordion-label]').textContent).toBe(
    'Filters',
  )
  expect(root.querySelector('[data-filter-reset]')).toBeNull()
  expect(root.querySelector('.lobby-picker-empty')).toBeNull()
  expect(compositions).toEqual([1])
  expect(filters.compositionFiltered).toBe(false)
})

it('filters maps by search text and resets every filter', () => {
  const { root, filters, field, choose } = mountCatalog()
  const search = root.querySelector('input[type=search]')
  search.value = '  ile '
  search.dispatchEvent(new Event('input'))
  expect(visibleNames(root)).toEqual(['Île Étoilée'])
  expect(root.querySelector('[role=status]').textContent).toBe('1 map')
  const reset = root.querySelector('[data-filter-reset]')
  expect(reset).not.toBeNull()
  search.value = ''

  choose('faction', 'fixed')
  expect(root.querySelector('[data-filter-reset]')).toBe(reset)
  expect(visibleNames(root)).toEqual(['Grand Désert'])
  const summary = root.querySelector('[data-ui-accordion-summary]')
  const focus = vi.spyOn(summary, 'focus')
  root.querySelector('[data-filter-reset]').click()
  expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  expect(visibleNames(root)).toHaveLength(5)
  expect(root.querySelector('[data-filter-reset]')).toBeNull()
  choose('faction', 'fixed')
  expect(root.querySelector('[data-filter-reset]')).not.toBe(reset)
  filters.reset()
  expect(field('faction').value).toBe('')
})

it('filters maps by size, players, humans, computers and faction', () => {
  const { root, filters, choose, compositions } = mountCatalog()
  choose('size', 'S')
  expect(visibleNames(root)).toEqual(['Grand Désert'])
  expect(root.querySelector('[data-ui-accordion-label]').textContent).toBe(
    'Filters (1)',
  )
  choose('size', '')
  choose('players', 3)
  expect(visibleNames(root)).toEqual(['Oddity'])
  choose('players', '')
  choose('humans', 2)
  expect(filters.compositionFiltered).toBe(true)
  expect(visibleNames(root)).toEqual(['Île Étoilée'])
  expect(compositions.at(-1)).toBe(2)
  expect(filters.matchingHumans({ players: 4, humanCounts: [1, 2] })).toBe(2)
  choose('humans', '')
  choose('computers', 1)
  expect(visibleNames(root)).toEqual(['Grand Désert'])
  choose('computers', 2)
  expect(visibleNames(root)).toEqual(['Île Étoilée'])
  expect(compositions.at(-1)).toBe(2)
  choose('computers', '')
  choose('faction', 'fixed')
  expect(visibleNames(root)).toEqual(['Grand Désert'])
  choose('faction', 'choice')
  expect(visibleNames(root)).toEqual(['Île Étoilée'])
  choose('players', 2)
  expect(visibleNames(root)).toEqual([])
  const notice = root.querySelector('.lobby-picker-empty')
  expect(notice.textContent).toBe('No maps match your filters.')
  expect(root.querySelector('[role=status]').textContent).toBe('0 maps')
  choose('players', '')
  expect(root.querySelector('.lobby-picker-empty')).toBeNull()
  expect(notice.isConnected).toBe(false)
})

it('keeps a still valid selection, translates labels and disables the panel', () => {
  const { root, filters, field, choose } = mountPicker()
  const maps = [
    entry(root, 'One', { width: 36, height: 36, players: 2, humans: 1 }),
    entry(root, 'Two', { width: 72, height: 72, players: 4, humans: 2 }),
  ]
  filters.update(maps)
  choose('players', 4)
  const options = field('players').dataset.options
  filters.update(maps)
  expect(field('players').dataset.options).toBe(options)
  expect(field('players').value).toBe('4')
  const extra = entry(root, 'Three', {
    width: 36,
    height: 36,
    players: 6,
    humans: 1,
  })
  filters.update([...maps, extra])
  expect(values(field('players'))).toEqual(['', '2', '4', '6'])
  expect(field('players').value).toBe('4')
  extra.row.remove()
  filters.update(maps.slice(0, 1), { french: true })
  expect(field('players').value).toBe('')
  expect(field('size').previousElementSibling.textContent).toBe('Taille')
  expect(field('faction').options[1].textContent).toBe('Au choix')
  expect(root.querySelector('[role=status]').textContent).toBe('1 carte')
  const search = root.querySelector('input[type=search]')
  search.value = 'Introuvable'
  search.dispatchEvent(new Event('input'))
  expect(root.querySelector('.lobby-picker-empty').textContent).toBe(
    'Aucune carte ne correspond à ces filtres.',
  )
  filters.clear()
  expect(root.querySelector('[data-filter-reset]')).toBeNull()
  filters.update(maps, { french: true })
  expect(root.querySelector('[role=status]').textContent).toBe('2 cartes')
  choose('size', 'M')
  expect(root.querySelector('[data-filter-reset]').textContent).toBe(
    'Réinitialiser',
  )
  expect(root.querySelector('[data-ui-accordion-label]').textContent).toBe(
    'Filtres (1)',
  )

  const panel = root.querySelector('.scenario-filters')
  const disclosure = panel.querySelector('[data-ui-accordion]')
  const reset = root.querySelector('[data-filter-reset]')
  disclosure.open = true
  root.querySelector('input[type=search]').value = 'two'
  filters.update(maps, { enabled: false })
  expect(root.querySelector('.scenario-filters')).toBeNull()
  expect(root.querySelector('input[type=search]').value).toBe('')
  expect(root.querySelector('[data-filter-reset]')).toBeNull()
  filters.clear()
  expect(visibleNames(root)).toEqual(['One', 'Two'])
  filters.update(maps)
  expect(root.querySelector('.scenario-filters')).not.toBe(panel)
  expect(root.querySelector('[data-ui-accordion]').open).toBe(false)
  expect(field('size').value).toBe('')
  choose('size', 'M')
  reset.click()
  expect(visibleNames(root)).toEqual(['Two'])
})

it('keeps the scenario panel detached while opening a non-map picker first', () => {
  const { root, filters } = mountPicker()
  const choices = [entry(root, 'Castle')]
  expect(root.querySelector('.scenario-filters')).toBeNull()
  filters.update(choices, { enabled: false })
  expect(root.querySelector('.scenario-filters')).toBeNull()
  expect(visibleNames(root)).toEqual(['Castle'])
  const search = root.querySelector('input[type=search]')
  search.value = 'Missing'
  search.dispatchEvent(new Event('input'))
  expect(root.querySelector('.lobby-picker-empty').textContent).toBe(
    'No matching choices.',
  )
})
