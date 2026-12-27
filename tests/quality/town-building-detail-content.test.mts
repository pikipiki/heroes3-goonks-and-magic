import { expect, it, vi } from 'vitest'
import { buildingDetailContent } from '../../generated/web/town-building-detail-content.mjs'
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
  state: 7,
  allowed: true,
}
const ARTWORK: BuildingArtwork = {
  warm: vi.fn(),
  artURL: vi.fn(),
  picture: vi.fn(),
  cost: vi.fn(),
  pictureURL: vi.fn().mockReturnValue('/town.png'),
  costRows: vi.fn(),
}

it('prepares creature benefits and the next building without interpreting game text as HTML', () => {
  localeSession.language = 'en'

  const tower: BuildingCard = {
    id: 3,
    name: 'Archer Tower',
    state: 8,
    missingPrerequisites: [FORT.id],
    unlocksCreature: { id: 4, name: 'Archer', key: 'core:archer' },
    description: 'Train several Archers.',
  }
  const content = buildingDetailContent(
    ARTWORK,
    VIEW,
    { turn: true, buildings: [FORT, tower] },
    tower,
  )

  expect(content.title).toBe('Archer Tower')
  expect(content.effects).toEqual(['Train several Archers.'])
  expect(content.artworkUrl).toBe('/town.png')
  expect(content.benefitHeading).toBe('Unlocked after construction')
  expect(content.benefit).toMatchObject({
    kind: 'creature',
    name: 'Archer',
    portrait: { kind: 'canvas', creatureId: '4' },
  })
  expect(content.blocker).toEqual({
    kind: 'prerequisite',
    instruction: 'Build first',
    buildingName: 'Fort',
  })
})

it('deduplicates effects for an existing building and retains the distinct varieties', () => {
  localeSession.language = 'fr'

  const built = { ...TAVERN, built: true, description: 'Recruter un héros.' }
  const variants = [
    built,
    { ...built, id: 4, description: 'Améliore le moral.' },
    { ...built, id: 5 },
    { ...TAVERN, id: 6 },
  ]
  const content = buildingDetailContent(
    ARTWORK,
    VIEW,
    { turn: true },
    { ...built, variants },
  )

  expect(content.effects).toEqual(['Recruter un héros.', 'Améliore le moral.'])
  expect(content.effectsHeading).toBe('Effets selon la variante')
  expect(content.benefitHeading).toBe('')
  expect(content.blocker).toBeUndefined()
})

it('keeps waiting, growth, turn and project messages distinct', () => {
  localeSession.language = 'en'

  const playerTurn = { turn: true }
  const otherTurn = { turn: false }
  const project = { ...VIEW, project: { id: FORT.id, steps: [FORT.id] } }
  const growth = { ...FORT, key: 'core:citadel' }
  const blocked = { ...FORT, state: 5, allowed: false }
  const growthView = buildingDetailContent(ARTWORK, VIEW, playerTurn, growth)
  const waiting = buildingDetailContent(ARTWORK, VIEW, otherTurn, FORT)
  const tomorrow = buildingDetailContent(ARTWORK, project, playerTurn, blocked)
  const projectWaiting = buildingDetailContent(
    ARTWORK,
    project,
    otherTurn,
    FORT,
  )
  const none = buildingDetailContent(ARTWORK, VIEW, playerTurn, FORT)
  const unknownCreature = { ...FORT, unlocksCreature: { id: 8 } }
  const creature = buildingDetailContent(
    ARTWORK,
    VIEW,
    playerTurn,
    unknownCreature,
  )
  const withEffect = buildingDetailContent(ARTWORK, VIEW, playerTurn, {
    ...FORT,
    description: 'Keeps invaders out.',
  })

  expect(growthView.benefit).toEqual({
    kind: 'growth',
    label: 'Base creature growth',
    amount: '+50 %',
  })
  expect(growthView.benefitHeading).toBe('After construction')
  expect(waiting.blocker?.instruction).toBe('Available on your turn')
  expect(tomorrow.blocker?.instruction).toBe(
    'The town has already built today. You can build again tomorrow.',
  )
  expect(projectWaiting.blocker?.instruction).toBe('Available on your turn')
  expect(none.blocker).toBeUndefined()
  expect(none.benefitHeading).toBe('')
  expect(creature.benefit).toMatchObject({ kind: 'creature', name: '' })
  expect(withEffect.benefitHeading).toBe('After construction')
})
