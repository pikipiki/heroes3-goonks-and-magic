import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { CreatureInspectionDescription } from './CreatureInspectionDescription'

import type { AbilityLine } from '../RecruitNarrative/RecruitNarrative.types'

it('renders narrative abilities and spells branches', () => {
  const abilityLines: readonly AbilityLine[] = [
    {
      label: 'poison',
      fragments: [
        { text: 'Deals ', emphasis: false },
        { text: 'Poison', emphasis: true },
        { text: ' damage.', emphasis: false },
      ],
    },
  ]
  const spellDetails = { heading: 'Spells', effects: ['Fireball', 'Ice'] }

  const { rerender } = render(
    <CreatureInspectionDescription
      rows={[]}
      description="A sturdy creature."
      abilityHeading="Abilities"
      emptyAbilityLabel="No abilities."
      abilities={abilityLines}
      spells={null}
    />,
  )

  expect(screen.getByText('A sturdy creature.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Abilities' })).toBeInTheDocument()
  expect(screen.getByRole('listitem')).toHaveTextContent('Deals Poison damage.')
  expect(screen.getByText('Poison').tagName).toBe('STRONG')
  expect(screen.queryByText('No abilities.')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('heading', { name: 'Spells' }),
  ).not.toBeInTheDocument()

  rerender(
    <CreatureInspectionDescription
      rows={[]}
      description="A sturdy creature."
      abilityHeading="Abilities"
      emptyAbilityLabel="No abilities."
      abilities={[]}
      spells={spellDetails}
    />,
  )

  expect(screen.getByText('No abilities.')).toBeInTheDocument()
  expect(
    screen.queryByRole('heading', { name: 'Abilities' }),
  ).not.toBeInTheDocument()
  expect(screen.queryByText('Poison')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Spells' })).toBeInTheDocument()
  expect(screen.getByText('Fireball')).toBeInTheDocument()
  expect(screen.getByText('Ice')).toBeInTheDocument()
})
