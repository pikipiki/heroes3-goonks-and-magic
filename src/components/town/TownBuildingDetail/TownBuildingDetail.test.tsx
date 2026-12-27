import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { TownBuildingDetail } from './TownBuildingDetail'

import type { CreaturePortraitCanvas } from '../../creature/CreaturePortrait/CreaturePortrait.types'
import type { TownBuildingDetailProps } from './TownBuildingDetail.types'

const EMPTY: TownBuildingDetailProps = {
  title: 'Town Hall',
  artworkUrl: undefined,
  effects: [],
  effectsHeading: 'Effects by variant',
  benefit: undefined,
  benefitHeading: '',
  blocker: undefined,
  paintCanvas: vi.fn(),
}

it('keeps the plain building title available for focus without inventing a benefit', () => {
  render(<TownBuildingDetail {...EMPTY} />)

  expect(screen.getByRole('heading', { name: 'Town Hall' })).toHaveAttribute(
    'tabindex',
    '-1',
  )
  expect(screen.queryByRole('paragraph')).not.toBeInTheDocument()
})

it('shows a single effect and the prerequisite for a creature building', () => {
  const paintCanvas = vi.fn()
  const portrait: CreaturePortraitCanvas = {
    kind: 'canvas',
    creatureId: '4',
    creatureKey: 'core:archer',
    label: 'Archer',
  }

  render(
    <TownBuildingDetail
      {...EMPTY}
      title="Archer Tower"
      artworkUrl="/tower.png"
      effects={['Trains archers.']}
      benefitHeading="Unlocked after construction"
      benefit={{
        kind: 'creature',
        label: 'Currently locked',
        name: 'Archer',
        portrait,
      }}
      blocker={{
        kind: 'prerequisite',
        instruction: 'Build first',
        buildingName: 'Fort',
      }}
      paintCanvas={paintCanvas}
    />,
  )

  expect(
    screen.getByRole('heading', { name: 'Unlocked after construction' }),
  ).toBeVisible()
  expect(screen.getByRole('img', { name: 'Archer' })).toBeVisible()
  expect(paintCanvas).toHaveBeenCalledWith(
    screen.getByRole('img', { name: 'Archer' }),
  )
  expect(screen.getByText('Trains archers.')).toBeVisible()
  expect(screen.getByText('Build first')).toBeVisible()
  expect(screen.getByText('Fort')).toBeVisible()
})

it('shows distinct effects, growth and the blocking reason', () => {
  render(
    <TownBuildingDetail
      {...EMPTY}
      effects={['Gain gold.', 'Gain wood.']}
      benefitHeading="After construction"
      benefit={{
        kind: 'growth',
        label: 'Base creature growth',
        amount: '+50 %',
      }}
      blocker={{
        kind: 'reason',
        instruction: 'Available on your turn',
        buildingName: '',
      }}
    />,
  )

  expect(
    screen.getByRole('heading', { name: 'Effects by variant' }),
  ).toBeVisible()
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  expect(screen.getByText('Base creature growth')).toBeVisible()
  expect(screen.getByText('Available on your turn')).toBeVisible()
})

it('can show effects in the benefit section without a separate bonus', () => {
  render(
    <TownBuildingDetail
      {...EMPTY}
      effects={['Gain gold.']}
      benefitHeading="After construction"
    />,
  )

  expect(screen.getByText('Gain gold.')).toBeVisible()
})
