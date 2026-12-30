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
import { rankCells, slideTo } from './rank-slider-fixtures.mts'
import { required } from '../../src/browser/required-value.mts'
import type {
  CreatureViewState,
  PreviewCreature,
} from '../../src/browser/creature-view-state.mts'

interface HallState {
  current: ReturnType<typeof hallDouble> | null
}

interface RankPreviewModule {
  mountRankPreview(host: HTMLElement, options: object): void
}

declare const globalThis: {
  Image: new () => { decode(): Promise<void> }
}

const hall = vi.hoisted((): HallState => {
  globalThis.Image = class QuietImage {
    decode(): Promise<void> {
      return Promise.resolve()
    }
  }

  return { current: null }
})

vi.mock('../../web/recruitment-hall.mjs', () => ({
  createRecruitmentHall: () => hall.current,
}))
vi.mock('../../web/creature-portraits.mjs', () => ({
  creaturePortrait: (unit: { id: string | number }) =>
    `<i class="portrait" data-id="${unit.id}"></i>`,
}))

const { createCreaturePresentation } =
  await import('../../web/creature-presentation.mjs')

useStyleIterator()

let context: ReturnType<typeof canvasContext>

beforeEach((): void => {
  context = canvasContext()
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(320)
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(240)
})

afterEach((): void => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const mount = (): ReturnType<typeof mountPresentation> => {
  hall.current = hallDouble()

  return mountPresentation(createCreaturePresentation)
}

const creatureState = <Unit extends PreviewCreature>(
  unit: Unit,
  extra: Partial<Omit<CreatureViewState, 'mode' | 'creatureUnit'>> = {},
): CreatureViewState => ({
  mode: 'creature',
  creatureUnit: unit,
  ...extra,
})

const rankStats = (
  rank: number,
): {
  attack: number
  defense: number
  damageMin: number
  damageMax: number
  health: number
  speed: number
} => ({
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

it('previews the attributes gained at another rank', async (): Promise<void> => {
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

  const showTab = (name: string): Promise<void> =>
    player.user.click(screen.getByRole('tab', { name }))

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

  const slider = (): HTMLInputElement | null =>
    screen.queryByRole<HTMLInputElement>('slider')

  const text = (): string | null => view.panel.textContent

  expect(view.panel.textContent).toContain('32 000 / 36 000 XP')
  expect(text()).toContain('Valeurs actuelles')

  await slideTo(required(slider(), 'slider'), 6)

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

  await slideTo(required(slider(), 'slider'), 3)

  expect(text()).toContain('Rang 3 · déjà dépassé')
  expect(rankCells(view.panel)[0]).toBe('2▼ 2')

  await slideTo(required(slider(), 'slider'), 5)

  expect(text()).toContain('Valeurs actuelles')
  expect(rankCells(view.panel)).toEqual(['4', '5', '1–3', '10', '4'])
  expect(text()).not.toMatch(/[▲▼]/u)

  await showTab('Description')

  expect(slider()).toBeNull()

  await showTab('Expérience des troupes')

  const activeSlider = slider()

  if (activeSlider === null) {
    throw new Error('Missing slider')
  }

  expect(activeSlider.value).toBe('5')
  expect(await within(view.panel).findByLabelText(radarName)).toBeTruthy()
  expect(rankCells(view.panel)).toHaveLength(5)
})

it('falls back to the rank values when the unit misses an attribute', async (): Promise<void> => {
  vi.stubGlobal(
    'ResizeObserver',
    class QuietResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )

  const { mountRankPreview }: RankPreviewModule =
    await import('../../web/creature-rank-preview.mjs')
  const host = document.createElement('div')

  document.body.append(host)
  mountRankPreview(host, {
    ranks: rankLadder,
    currentRank: 5,
    language: 'en',
    unit: { ...pikeman, attack: undefined },
  })

  const cells = (): (string | null)[] => rankCells(host)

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
