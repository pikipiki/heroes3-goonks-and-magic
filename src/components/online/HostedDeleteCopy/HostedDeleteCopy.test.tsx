import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HostedDeleteCopy } from './HostedDeleteCopy'

it('shows the delete title, game name and explanation', () => {
  const props = {
    title: 'Delete this game?',
    gameName: 'The Lost Mine',
    explanation: 'The save and access for every player will be removed.',
  }

  render(<HostedDeleteCopy {...props} />)

  expect(
    screen.getByRole('heading', { name: 'Delete this game?', level: 2 }),
  ).toBeInTheDocument()
  expect(screen.getByText('The Lost Mine')).toBeInTheDocument()
  expect(
    screen.getByText('The save and access for every player will be removed.'),
  ).toBeInTheDocument()
})
