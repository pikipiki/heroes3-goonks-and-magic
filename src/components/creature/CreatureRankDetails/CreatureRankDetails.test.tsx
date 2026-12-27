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

  const [value, comparison] = screen.getAllByRole('definition')
  const progress = screen.getByRole('progressbar', { name: 'Armor · 7 → 8' })

  expect(value).toHaveTextContent('8▲ 1')
  expect(progress).toBeVisible()
  expect(comparison).toContainElement(progress)
  expect(screen.queryByLabelText('Changed abilities')).not.toBeInTheDocument()
})
