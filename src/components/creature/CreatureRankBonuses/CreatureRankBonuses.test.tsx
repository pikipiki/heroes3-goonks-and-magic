import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { CreatureRankBonuses } from './CreatureRankBonuses'

describe('CreatureRankBonuses', (): void => {
  it('renders nothing without changes', (): void => {
    render(<CreatureRankBonuses label="Changed abilities" changes={[]} />)

    expect(screen.queryByLabelText('Changed abilities')).not.toBeInTheDocument()
  })

  it('renders two directional chips', (): void => {
    render(
      <CreatureRankBonuses
        label="Changed abilities"
        changes={[
          { label: 'Gained armor', tone: 'success' },
          { label: 'Lost armor', tone: 'error' },
        ]}
      />,
    )

    const bonuses = screen.getByLabelText('Changed abilities')

    expect(bonuses).toBeInTheDocument()
    expect(within(bonuses).getByText('Gained armor')).toBeInTheDocument()
    expect(within(bonuses).getByText('Lost armor')).toBeInTheDocument()
  })
})
