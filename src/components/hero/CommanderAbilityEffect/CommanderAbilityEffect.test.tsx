import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CommanderAbilityEffect } from './CommanderAbilityEffect'

it('shows a multiline effect and updates it', () => {
  const initialEffect = 'Attaque +1.\nDéfense +1.'
  const updatedEffect = 'Vitesse +1.'

  const { rerender } = render(<CommanderAbilityEffect effect={initialEffect} />)

  expect(screen.getByRole('paragraph')).toBeVisible()
  expect(screen.getByRole('paragraph').textContent).toBe(initialEffect)

  rerender(<CommanderAbilityEffect effect={updatedEffect} />)

  expect(screen.getByRole('paragraph')).toBeVisible()
  expect(screen.getByRole('paragraph').textContent).toBe(updatedEffect)
})

it('always renders the paragraph for an empty effect', () => {
  const emptyEffect = ''

  render(<CommanderAbilityEffect effect={emptyEffect} />)

  expect(screen.getByRole('paragraph')).toBeVisible()
  expect(screen.getByRole('paragraph')).toBeEmptyDOMElement()
})
