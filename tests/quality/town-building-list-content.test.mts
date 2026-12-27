import { expect, it, vi } from 'vitest'
import { buildingListContent } from '../../generated/web/town-building-list-content.mjs'
import { localeSession } from '../../src/browser/locale-state.mts'

import type { BuildingArtwork } from '../../src/browser/town-building-artwork.mts'
import type {
  BuildingCard,
  ConstructionView,
} from '../../src/browser/town-building-model.mts'

vi.mock(
  '../../generated/web/locale-state.mjs',
  () => import('../../src/browser/locale-state.mts'),
)

vi.mock('../../web/ui/mui-runtime.mjs', async () => {
  const { readMessage } = await import('../../src/i18n/messages')

  return { readMessage }
})

const VIEW: ConstructionView = {
  tab: 'unbuilt',
  filter: '',
  selected: null,
  lockedOpen: false,
  projectExpanded: undefined,
  unlockRoute: null,
  project: null,
  construction: undefined,
}
const TAVERN: BuildingCard = {
  id: 1,
  key: 'core:tavern',
  name: 'Tavern',
  state: 7,
  allowed: true,
}
const FORT: BuildingCard = {
  id: 2,
  key: 'core:fort',
  name: 'Fort',
  state: 0,
  needsGrail: true,
}
const MARKET: BuildingCard = {
  id: 3,
  key: 'core:marketplace',
  name: 'Marketplace',
  state: 2,
  built: true,
}
const ARTWORK: BuildingArtwork = {
  warm: vi.fn(),
  artURL: vi.fn(),
  picture: vi.fn(),
  cost: vi.fn(),
  pictureURL: vi.fn().mockReturnValue('/town.png'),
  costRows: vi
    .fn()
    .mockReturnValue([{ resourceKey: 'gold', amount: '500', label: 'Gold' }]),
}

it('separates available cards and locked categories during the turn', () => {
  localeSession.language = 'en'

  const onLockChange = vi.fn()
  const content = buildingListContent(
    ARTWORK,
    VIEW,
    { turn: true },
    [TAVERN, FORT, MARKET],
    onLockChange,
  )

  expect(content.available).toMatchObject({
    label: 'Available now',
    buildings: [
      { name: 'Tavern', artworkUrl: '/town.png', cost: [{ amount: '500' }] },
    ],
  })
  expect(content.groups).toMatchObject([
    {
      label: 'Défenses',
      buildings: [
        {
          name: 'Fort',
          caption: 'Amène un héros qui porte le Graal dans cette ville.',
          cost: [],
        },
      ],
    },
  ])
  expect(content.lock).toEqual({ label: 'To unlock', amount: 1, open: false })
  expect(content.onLockChange).toBe(onLockChange)
  expect(content.turnNotice).toBe('')
  expect(content.emptyNotice).toBe('')
})

it('shows built variants and omits the lock for a filtered group', () => {
  localeSession.language = 'fr'

  const onLockChange = vi.fn()
  const view = { ...VIEW, tab: 'built', filter: 'Économie' }
  const anotherMarket = { ...MARKET, id: 4 }
  const buildings = [
    { ...MARKET, variants: [MARKET, anotherMarket] },
    anotherMarket,
    TAVERN,
  ]
  const content = buildingListContent(
    ARTWORK,
    view,
    { turn: true },
    buildings,
    onLockChange,
  )

  expect(content.available).toBeUndefined()
  expect(content.lock).toBeUndefined()
  expect(content.groups).toMatchObject([
    {
      label: 'Économie',
      buildings: [
        { name: 'Marketplace', caption: '2 variantes' },
        { caption: '' },
      ],
    },
  ])
})

it('keeps waiting buildings visible and gives the matching empty message', () => {
  localeSession.language = 'en'

  const onLockChange = vi.fn()
  const state = { turn: false }
  const waiting = buildingListContent(
    ARTWORK,
    VIEW,
    state,
    [TAVERN],
    onLockChange,
  )
  const filtered = buildingListContent(
    ARTWORK,
    { ...VIEW, filter: 'Défenses' },
    state,
    [TAVERN],
    onLockChange,
  )
  const emptyBuilt = buildingListContent(
    ARTWORK,
    { ...VIEW, tab: 'built' },
    state,
    [TAVERN],
    onLockChange,
  )
  const emptyUnbuilt = buildingListContent(
    ARTWORK,
    VIEW,
    state,
    [MARKET],
    onLockChange,
  )

  expect(waiting.turnNotice).toBe('Available on your turn')
  expect(waiting.groups).toMatchObject([
    { label: 'Recrutement', buildings: [{ name: 'Tavern' }] },
  ])
  expect(filtered.emptyNotice).toBe('No buildings in this category.')
  expect(emptyBuilt.emptyNotice).toBe('No buildings constructed yet.')
  expect(emptyUnbuilt.emptyNotice).toBe(
    'All buildings are already constructed.',
  )
})
