import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CommanderFactsList } from './CommanderFactsList'

it('renders the supplied terms and definitions', () => {
  const facts = (
    <>
      <dt>Attaque</dt>
      <dd>12</dd>
      <dt>Défense</dt>
      <dd>8</dd>
    </>
  )

  render(<CommanderFactsList>{facts}</CommanderFactsList>)

  expect(screen.getByText('Attaque')).toBeInTheDocument()
  expect(screen.getByText('12')).toBeInTheDocument()
  expect(screen.getByText('Défense')).toBeInTheDocument()
  expect(screen.getByText('8')).toBeInTheDocument()
})
