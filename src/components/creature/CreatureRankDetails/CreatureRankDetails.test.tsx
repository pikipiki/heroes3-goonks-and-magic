import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { CreatureRankDetails } from './CreatureRankDetails'

it('preserves the exposed stat, the gain and the comparison in the progress bar', () => {
  render(
    <CreatureRankDetails
      label="Rank attributes"
      rows={[
        {
          name: 'Armor',
          short: 'ARM',
          value: 8,
          gain: { label: '▲ 1', tone: 'success' },
          progress: { label: 'Armor · 7 → 8', value: 70, buffer: 80 },
        },
      ]}
      bonuses={{ label: 'Changed abilities', changes: [] }}
    />,
  )

  expect(screen.getByRole('definition')).toHaveTextContent('8▲ 1')
  expect(
    screen.getByRole('progressbar', { name: 'Armor · 7 → 8' }),
  ).toBeVisible()
  expect(screen.queryByLabelText('Changed abilities')).not.toBeInTheDocument()
})
