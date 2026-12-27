import { expect, it, vi } from 'vitest'
import { buildingDock } from '../../generated/web/town-building-dock.mjs'
import { localeSession } from '../../src/browser/locale-state.mts'

import type { BuildingArtwork } from '../../src/browser/town-building-artwork.mts'
import type {
  ConstructionBuilding,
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
const FORT: ConstructionBuilding = {
  id: 2,
  key: 'core:fort',
  name: 'Fort',
  state: 7,
  allowed: true,
}
const COST = [{ resourceKey: 'gold', amount: '500', label: 'Gold' }]
const ARTWORK: BuildingArtwork = {
  warm: vi.fn(),
  artURL: vi.fn(),
  picture: vi.fn(),
  cost: vi.fn(),
  pictureURL: vi.fn(),
  costRows: vi.fn().mockReturnValue(COST),
}

it('chooses the prerequisite or returns after completing a creature route', () => {
  localeSession.language = 'en'

  const tower: ConstructionBuilding = {
    id: 3,
    name: 'Archer Tower',
    state: 8,
    missingPrerequisites: [FORT.id],
  }
  const state = { turn: true, buildings: [FORT, tower] }
  const completed = { ...tower, built: true }
  const route = { ...VIEW, unlockRoute: { id: tower.id } }
  const first = buildingDock(ARTWORK, route, state, tower)
  const done = buildingDock(ARTWORK, route, state, completed)

  expect(first).toEqual({
    backLabel: 'Back',
    action: {
      kind: 'prerequisite',
      buildingId: FORT.id,
      label: 'Go to Fort ›',
    },
    cost: [],
    costLabel: undefined,
  })
  expect(done).toEqual({
    backLabel: 'Back',
    action: undefined,
    cost: [],
    costLabel: undefined,
  })
})

it('shows the right action for the engine state and hides the price after construction', () => {
  localeSession.language = 'fr'

  const ownTurn = { turn: true }
  const otherTurn = { turn: false }
  const pending = { ...VIEW, construction: FORT.id }
  const build = buildingDock(ARTWORK, VIEW, ownTurn, FORT)
  const waiting = buildingDock(ARTWORK, VIEW, otherTurn, FORT)
  const building = buildingDock(ARTWORK, pending, ownTurn, FORT)
  const built = buildingDock(ARTWORK, VIEW, ownTurn, { ...FORT, built: true })
  const grail = buildingDock(ARTWORK, VIEW, ownTurn, {
    ...FORT,
    key: 'core:grail',
  })

  expect(build).toEqual({
    backLabel: 'Retour',
    action: { kind: 'construction', label: 'Construire', disabled: false },
    cost: COST,
    costLabel: 'Coût de construction',
  })
  expect(waiting.action).toMatchObject({ label: 'Construire', disabled: true })
  expect(building.action).toMatchObject({
    label: 'Construction en cours…',
    disabled: true,
  })
  expect(built).toMatchObject({
    action: { label: 'Voir', disabled: false },
    cost: [],
    costLabel: undefined,
  })
  expect(grail.action).toMatchObject({
    label: 'Installer le Graal',
    disabled: false,
  })
})
