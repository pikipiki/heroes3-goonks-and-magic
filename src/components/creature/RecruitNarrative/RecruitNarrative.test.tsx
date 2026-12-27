import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { RecruitNarrative } from './RecruitNarrative'

describe('RecruitNarrative', () => {
  it('renders the sparse empty state', () => {
    render(
      <RecruitNarrative
        abilityHeading="Abilities"
        emptyAbilityLabel="No abilities"
        abilities={[]}
      />,
    )

    expect(screen.getByText('No abilities')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Abilities' }),
    ).not.toBeInTheDocument()
  })

  it('renders populated traits and abilities', () => {
    render(
      <RecruitNarrative
        movementLabel="Walk 6"
        rangedLabel="Ranged 2"
        description="A steady recruit."
        abilityHeading="Abilities"
        emptyAbilityLabel="No abilities"
        abilities={[
          {
            label: 'Claw',
            fragments: [
              { text: 'Sharp ', emphasis: false },
              { text: 'claw', emphasis: true },
            ],
          },
          {
            label: 'Howl',
            fragments: [{ text: 'Howl', emphasis: false }],
          },
        ]}
      />,
    )

    expect(screen.getByText('Walk 6')).toBeInTheDocument()
    expect(screen.getByText('Ranged 2')).toBeInTheDocument()
    expect(screen.getByText('A steady recruit.')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Abilities' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('claw').tagName).toBe('STRONG')
    expect(screen.queryByText('No abilities')).not.toBeInTheDocument()
  })
})
