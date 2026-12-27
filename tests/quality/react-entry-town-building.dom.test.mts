import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  showTownBuildingContent,
  showTownBuildingDetail,
  showTownBuildingDock,
  showTownBuildingList,
  showTownBuildingListFrame,
} from '../../src/main.tsx'

const buildings = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(buildings)
})

afterEach(() => {
  disposeMaterialRoot(buildings, false)
})

it('mounts the category, selected panel and optional Graal action', () => {
  const tabs: Parameters<typeof showTownBuildingListFrame>[1]['tabs'] = [
    { status: 'unbuilt', label: 'To build', count: 2 },
    { status: 'built', label: 'Built', count: 1 },
  ]
  const frame = {
    statusLabel: 'Building status',
    tabs,
    categoryLabel: 'Building category',
    category: '',
    categories: [{ value: '', label: 'All' }],
  }

  showTownBuildingListFrame(buildings, {
    ...frame,
    selected: 'unbuilt',
    grailLabel: 'Graal',
  })

  expect(
    screen.getByRole('combobox', { name: 'Building category' }),
  ).toBeTruthy()
  expect(
    screen.getByRole('option', { name: 'All', selected: true }),
  ).toBeTruthy()
  expect(
    screen.getByRole('tab', { name: 'To build 2', selected: true }),
  ).toBeTruthy()
  expect(screen.getByRole('tabpanel', { name: 'To build 2' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Graal' })).toBeTruthy()

  showTownBuildingListFrame(buildings, {
    ...frame,
    selected: 'built',
    grailLabel: null,
  })

  expect(screen.getByRole('tabpanel', { name: 'Built 1' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Graal' })).toBeNull()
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

it('mounts construction details with and without a project', () => {
  const availability = 'Ready to build'
  const side = { availability, dockCost: false, price: null, completion: null }

  showTownBuildingContent(buildings, null, side)

  expect(screen.getAllByRole('article')).toHaveLength(2)
  expect(screen.getByText(availability)).toBeTruthy()
  expect(screen.queryByRole('tablist')).toBeNull()

  showTownBuildingContent(
    buildings,
    {
      label: 'Construction dependencies',
      goalLabel: 'Goal',
      goalName: 'Fort',
      expanded: true,
      steps: {
        label: 'Construction steps',
        activeId: 1,
        steps: [{ id: 1, label: 'Town Hall', completed: true }],
      },
      onExpanded: vi.fn(),
    },
    {
      ...side,
      price: { kind: 'construction', label: 'Construction cost', rows: [] },
      completion: { label: 'Creature unlocked', creatureName: 'Pikeman' },
    },
  )

  expect(
    screen.getByRole('tablist', { name: 'Construction steps' }),
  ).toBeTruthy()
  expect(
    screen.getByRole('tab', { name: 'Town Hall', selected: true }),
  ).toBeTruthy()
  expect(screen.getAllByRole('article')).toHaveLength(2)
  expect(screen.getByText('Construction cost')).toBeTruthy()
  expect(screen.getByText('Pikeman', { exact: false })).toBeTruthy()
})
