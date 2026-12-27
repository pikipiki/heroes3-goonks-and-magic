import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { CreatureExperience } from './CreatureExperience'

import type { CreatureExperienceProps } from './CreatureExperience.types'

it('keeps combat stats, progress, bonuses and rank preview independent', () => {
  const values: CreatureExperienceProps = {
    stats: [{ key: 'attack', name: 'Attack', short: 'Atk', value: '4' }],
    sectionLabel: 'Troop experience',
    rankLabel: 'Rank 2 / 10',
    rank: 2,
    maximumRank: 10,
    experienceText: '250 / 400 XP',
    progress: { label: 'XP to rank 3', percent: 40 },
    bonusesLabel: 'Current rank bonuses',
    bonuses: [
      { label: 'defense', fragments: [{ text: '+1 Defense', emphasis: true }] },
    ],
    hasPreview: true,
  }
  const { rerender } = render(<CreatureExperience {...values} />)

  expect(screen.getByRole('region', { name: 'Troop experience' })).toBeVisible()
  expect(screen.getByRole('definition')).toHaveTextContent('4')
  expect(
    screen.getByRole('progressbar', { name: 'XP to rank 3' }),
  ).toHaveAttribute('aria-valuenow', '40')
  expect(screen.getByText('Current rank bonuses')).toBeVisible()
  expect(screen.getByText('+1 Defense')).toBeVisible()

  rerender(
    <CreatureExperience
      {...values}
      stats={null}
      progress={null}
      bonuses={[]}
      hasPreview={false}
      experienceText="Maximum rank reached."
    />,
  )

  expect(screen.getByText('Maximum rank reached.')).toBeVisible()
  expect(screen.queryByRole('definition')).not.toBeInTheDocument()
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  expect(screen.queryByText('Current rank bonuses')).not.toBeInTheDocument()
})
