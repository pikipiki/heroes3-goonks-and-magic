import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  showTownBuildingDetail,
  showTownBuildingDock,
  showTownBuildingList,
} from '../../src/main.tsx'

const buildings = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(buildings)
})

afterEach(() => {
  disposeMaterialRoot(buildings, false)
})

it('mounts the list of available buildings through the shared entry point', () => {
  showTownBuildingList(buildings, {
    turnNotice: '',
    emptyNotice: 'No buildings are available.',
    available: undefined,
    groups: [],
    lock: undefined,
    onLockChange: vi.fn(),
  })

  expect(screen.getByText('No buildings are available.')).toBeTruthy()
})

it('mounts the building title and effect through the shared entry point', () => {
  showTownBuildingDetail(buildings, {
    title: 'Town Hall',
    artworkUrl: undefined,
    effects: ['Provides gold'],
    effectsHeading: 'Effects',
    benefit: undefined,
    benefitHeading: '',
    blocker: undefined,
    paintCanvas: vi.fn(),
  })

  expect(screen.getByRole('heading', { name: 'Town Hall' })).toBeTruthy()
  expect(screen.getByText('Provides gold')).toBeTruthy()
})

it('mounts the construction and back buttons through the shared entry point', () => {
  showTownBuildingDock(buildings, {
    backLabel: 'Back to buildings',
    action: { kind: 'construction', label: 'Build', disabled: false },
    cost: [],
    costLabel: undefined,
  })

  expect(screen.getByRole('button', { name: 'Build' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Back to buildings' })).toBeTruthy()
})
