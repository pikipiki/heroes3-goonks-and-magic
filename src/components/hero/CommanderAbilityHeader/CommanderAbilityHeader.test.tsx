import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CommanderAbilityHeader } from './CommanderAbilityHeader'

it('renders the ability icon, title and status', () => {
  render(
    <CommanderAbilityHeader icon="ATK+DEF" title="Fireball" status="Learned" />,
  )

  expect(screen.getByText('ATK+DEF')).toHaveClass('tree-combination')
  expect(screen.getByText('Fireball')).toHaveClass('tree-ability-title')
  expect(screen.getByText('Learned')).toHaveClass('MuiChip-label')
})
