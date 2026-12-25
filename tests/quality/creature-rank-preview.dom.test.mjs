import { screen, within } from 'storybook/test'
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
import { playerControls } from './mobile-user-fixtures.mjs'
import { rankCells, slideTo } from './rank-slider-fixtures.mjs'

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
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(320)
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(240)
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

const radarName = 'Radar des 5 forces : rang 5 comparé au rang 5'

it('previews the attributes gained at another rank', async () => {
  vi.stubGlobal(
    'ResizeObserver',
    class QuietResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )

  const view = mount()

  localeSession.language = 'fr'

  const player = playerControls(view.panel)

  const showTab = (name) => player.user.click(screen.getByRole('tab', { name }))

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
  await showTab('Expérience des troupes')

  const slider = () => screen.queryByRole('slider')

  const text = () => view.panel.textContent

  expect(view.panel.textContent).toContain('32 000 / 36 000 XP')
  expect(text()).toContain('Valeurs actuelles')

  await slideTo(slider(), 6)

  expect(text()).toContain('Aperçu au rang 6 · 36 000 XP')
  expect(rankCells(view.panel)).toEqual([
    '5▲ 1',
    '6▲ 1',
    '2–4▲ 1/1',
    '19▲ 9',
    '4',
  ])
  expect(
    within(view.panel).getByLabelText('Capacités modifiées').textContent,
  ).toBe('▲ Fearless')

  await slideTo(slider(), 3)

  expect(text()).toContain('Rang 3 · déjà dépassé')
  expect(rankCells(view.panel)[0]).toBe('2▼ 2')

  await slideTo(slider(), 5)

  expect(text()).toContain('Valeurs actuelles')
  expect(rankCells(view.panel)).toEqual(['4', '5', '1–3', '10', '4'])
  expect(text()).not.toMatch(/[▲▼]/u)

  await showTab('Description')

  expect(slider()).toBeNull()

  await showTab('Expérience des troupes')

  expect(slider().value).toBe('5')
  expect(await within(view.panel).findByLabelText(radarName)).toBeTruthy()
  expect(rankCells(view.panel)).toHaveLength(5)
})

it('falls back to the rank values when the unit misses an attribute', async () => {
  vi.stubGlobal(
    'ResizeObserver',
    class QuietResizeObserver {
      observe() {}
      unobserve() {}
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

  const cells = () => rankCells(host)

  expect(cells().slice(0, 2)).toEqual(['27▲ 1', '6▲ 1'])

  host.replaceChildren()
  mountRankPreview(host, { ranks: rankLadder, currentRank: 5, language: 'en' })

  expect(cells()[0]).toBe('27▲ 1')

  host.replaceChildren()
  mountRankPreview(host, { ranks: rankLadder, currentRank: 5, language: 'fr' })

  expect(within(host).getByRole('tab', { name: '5 forces' })).toBeTruthy()

  host.replaceChildren()
  mountRankPreview(host, {
    ranks: rankLadder,
    currentRank: 5,
    language: 'fr',
    selection: {},
  })

  expect(await within(host).findByLabelText(radarName)).toBeTruthy()
})
