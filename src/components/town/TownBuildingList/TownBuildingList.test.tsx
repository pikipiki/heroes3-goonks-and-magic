import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { TownBuildingList } from './TownBuildingList'

import type { TownBuildingListProps } from './TownBuildingList.types'

const LOCKED_BUILDINGS: TownBuildingListProps = {
  turnNotice: '',
  emptyNotice: '',
  available: undefined,
  groups: [
    {
      label: 'Recruitment',
      buildings: [
        {
          buildingId: 1,
          name: 'Barracks',
          summary: 'Recruits swordsmen.',
          artworkUrl: '/barracks.png',
          caption: 'Requires the fort',
          cost: [],
        },
      ],
    },
  ],
  lock: { label: 'To unlock', amount: 1, open: false },
  onLockChange: vi.fn(),
}

it('reveals the locked category, name and construction requirement', async () => {
  const user = userEvent.setup()
  const onLockChange = vi.fn()

  render(<TownBuildingList {...LOCKED_BUILDINGS} onLockChange={onLockChange} />)
  await user.click(screen.getByRole('button', { name: 'To unlock 1' }))

  expect(screen.getByRole('heading', { name: 'Recruitment 1' })).toBeVisible()
  expect(screen.getByRole('button', { name: /Barracks/u })).toBeVisible()
  expect(screen.getByText('Requires the fort')).toBeVisible()
  expect(onLockChange).toHaveBeenCalledWith(true)
})

it('shows availability, cost and notices when supplied', () => {
  const notice = 'All buildings are already constructed.'
  const turn = 'Wait your turn.'
  const available = {
    label: 'Available now',
    buildings: [
      {
        buildingId: 2,
        name: 'Tavern',
        summary: 'Recruit a hero.',
        artworkUrl: undefined,
        caption: '',
        cost: [{ resourceKey: 'gold', amount: '500', label: 'Gold' }],
      },
    ],
  }

  render(
    <TownBuildingList
      turnNotice={turn}
      emptyNotice={notice}
      available={available}
      groups={[]}
      lock={undefined}
      onLockChange={vi.fn()}
    />,
  )

  expect(screen.getByRole('button', { name: /Tavern/u })).toBeVisible()
  expect(screen.getByText('500 Gold')).toBeVisible()
  expect(screen.getByText(turn)).toBeVisible()
  expect(screen.getByText(notice)).toBeVisible()
})
