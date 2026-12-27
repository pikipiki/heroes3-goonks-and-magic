import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import { OnlineMatchRoster } from './OnlineMatchRoster'

test('shows and hides optional roster content', () => {
  const rosterProps = {
    heading: 'Match roster',
    names: ['Alice', 'Bob'],
    waitingLabel: 'Waiting for players',
    inviteLabel: 'Invite players',
  }

  const { rerender } = render(<OnlineMatchRoster {...rosterProps} />)

  expect(
    screen.getByRole('heading', { name: 'Match roster', level: 3 }),
  ).toBeInTheDocument()
  expect(screen.getByRole('list')).toBeInTheDocument()
  expect(screen.getByText('Alice')).toBeInTheDocument()
  expect(screen.getByText('Bob')).toBeInTheDocument()
  expect(screen.getByText('Waiting for players')).toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: 'Invite players' }),
  ).toBeInTheDocument()

  rerender(<OnlineMatchRoster heading="Match roster" names={[]} />)

  expect(screen.queryByRole('list')).not.toBeInTheDocument()
  expect(screen.queryByText('Waiting for players')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Invite players' }),
  ).not.toBeInTheDocument()
  expect(
    screen.getByRole('heading', { name: 'Match roster', level: 3 }),
  ).toBeInTheDocument()
})
