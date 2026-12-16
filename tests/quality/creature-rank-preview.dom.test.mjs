import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  canvasContext,
  hallDouble,
  mountPresentation,
  pikeman,
  useStyleIterator,
} from './creature-presentation-fixtures.mjs'

const hall = vi.hoisted(() => {
  globalThis.Image = class QuietImage {
    decode() {
      return Promise.resolve()
    }
  }
  return { current: null }
})
vi.mock('../../web/recruitment-families.mjs', () => ({
  createRecruitmentHall: () => hall.current,
}))
vi.mock('../../web/creature-portraits.mjs', () => ({
  creaturePortrait: (unit) => `<i class="portrait" data-id="${unit.id}"></i>`,
}))

const { createCreaturePresentation } =
  await import('../../web/creature-presentation.mjs')

useStyleIterator()
let context
beforeEach(() => {
  context = canvasContext()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const mount = () => {
  hall.current = hallDouble()
  return mountPresentation(createCreaturePresentation)
}
const creatureState = (unit, extra = {}) => ({
  mode: 'creature',
  creatureUnit: unit,
  ...extra,
})
const narrative = (view) =>
  view.panel.querySelector('.creature-description').textContent

const rankStats = (rank) => ({
  attack: 21 + rank,
  defense: 20 + rank,
  damageMin: 26 + rank,
  damageMax: 36 + rank,
  health: 176 + rank * 9,
  speed: 8,
})
const rankLadder = Array.from({ length: 11 }, (unused, rank) => ({
  rank,
  threshold: rank * 6000,
  bonuses: rank >= 6 ? ['Fearless'] : [],
  stats: rankStats(rank),
}))

it('previews the attributes gained at another rank', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class QuietResizeObserver {
      observe() {}
      disconnect() {}
    },
  )
  const view = mount()
  localeSession.language = 'fr'
  view.presentation.update(
    creatureState({
      ...pikeman,
      experienceRank: 5,
      experiencePerUnit: 32000,
      experienceEnabled: true,
      experienceBonuses: [],
      experienceRanks: rankLadder,
    }),
  )
  view.click('[data-creature-tab="statistics"]')
  const block = () => view.panel.querySelector('.creature-rank')
  expect(view.panel.textContent).toContain('32 000 / 36 000 XP')
  expect(block().textContent).toContain('Valeurs actuelles')
  const slider = block().querySelector('input[data-rank-preview]')
  slider.value = '6'
  slider.dispatchEvent(new Event('input', { bubbles: true }))
  expect(block().textContent).toContain('Aperçu au rang 6 · 36 000 XP')
  const values = [...block().querySelectorAll('.ui-stat-compare dd')].map(
    (cell) => cell.textContent,
  )
  expect(values).toEqual(['5▲ 1', '6▲ 1', '2–4▲ 1/1', '19▲ 9', '4'])
  expect(block().querySelector('.creature-rank__bonuses').textContent).toBe(
    '▲ Fearless',
  )
  slider.value = '3'
  slider.dispatchEvent(new Event('input', { bubbles: true }))
  expect(block().textContent).toContain('Rang 3 · déjà dépassé')
  expect(block().querySelector('.ui-stat-compare dd').textContent).toBe('2▼ 2')
  slider.value = '5'
  slider.dispatchEvent(new Event('input', { bubbles: true }))
  expect(block().textContent).toContain('Valeurs actuelles')
  expect(block().querySelectorAll('.MuiChip-root')).toHaveLength(0)
  view.click('[data-creature-tab="description"]')
  expect(block()).toBeNull()
  view.click('[data-creature-tab="statistics"]')
  expect(block().querySelector('input[data-rank-preview]').value).toBe('5')
  expect(
    view.panel.querySelector(
      '.creature-inspection__chart .creature-rank__radar',
    ),
  ).not.toBeNull()
  expect(block().querySelector('.ui-stat-compare')).not.toBeNull()
})

it('falls back to the rank values when the unit misses an attribute', async () => {
  vi.stubGlobal(
    'ResizeObserver',
    class QuietResizeObserver {
      observe() {}
      disconnect() {}
    },
  )
  const { mountRankPreview } =
    await import('../../web/creature-rank-preview.mjs')
  const host = document.createElement('div')
  document.body.append(host)
  mountRankPreview(host, {
    ranks: rankLadder,
    currentRank: 5,
    language: 'en',
    unit: { ...pikeman, attack: undefined },
  })
  const cells = () =>
    [...host.querySelectorAll('.ui-stat-compare dd')].map(
      (cell) => cell.textContent,
    )
  expect(cells().slice(0, 2)).toEqual(['27▲ 1', '6▲ 1'])
  host.replaceChildren()
  mountRankPreview(host, { ranks: rankLadder, currentRank: 5, language: 'en' })
  expect(cells()[0]).toBe('27▲ 1')
  host.replaceChildren()
  mountRankPreview(host, { ranks: rankLadder, currentRank: 5, language: 'fr' })
  expect(host.querySelector('[data-rank-view="radar"]').textContent).toBe(
    '5 forces',
  )
  host.replaceChildren()
  mountRankPreview(host, {
    ranks: rankLadder,
    currentRank: 5,
    language: 'fr',
    selection: {},
  })
  expect(host.querySelector('.creature-rank__radar')).not.toBeNull()
})
