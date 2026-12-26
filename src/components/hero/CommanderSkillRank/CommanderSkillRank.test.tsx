import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CommanderSkillRank } from './CommanderSkillRank'

it('renders an ordinary rank with the supplied label', () => {
  const label = 'Attaque : 3/6'

  render(<CommanderSkillRank value={3} maximum={6} label={label} />)

  expect(screen.getByRole('img', { name: label })).toBeInTheDocument()
})

it('clamps the maximum to the lower bound', () => {
  const label = 'Défense : 1/1'

  render(<CommanderSkillRank value={5} maximum={0} label={label} />)

  expect(screen.getByRole('img', { name: label })).toBeInTheDocument()
})

it('clamps the maximum and value to the upper bound', () => {
  const label = 'Vitesse : 10/10'

  render(<CommanderSkillRank value={20} maximum={15} label={label} />)

  expect(screen.getByRole('img', { name: label })).toBeInTheDocument()
})

it('clamps a negative value to zero', () => {
  const label = 'Magie : 0/5'

  render(<CommanderSkillRank value={-2} maximum={5} label={label} />)

  expect(screen.getByRole('img', { name: label })).toBeInTheDocument()
})
