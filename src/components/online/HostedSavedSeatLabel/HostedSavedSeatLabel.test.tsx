import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HostedSavedSeatLabel } from './HostedSavedSeatLabel'

it('renders the saved seat labels as inline siblings', () => {
  render(
    <HostedSavedSeatLabel
      gameName="Partie dédiée"
      referenceLabel="#abc123"
      presenceLabel="2 joueurs connectés"
    />,
  )

  expect(screen.getByText('Partie dédiée').tagName).toBe('STRONG')
  expect(screen.getByText('#abc123').tagName).toBe('SMALL')
  expect(screen.getByText('2 joueurs connectés').tagName).toBe('SPAN')
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})
