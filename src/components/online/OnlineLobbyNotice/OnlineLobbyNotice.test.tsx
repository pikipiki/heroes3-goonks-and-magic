import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { OnlineLobbyNotice } from './OnlineLobbyNotice'

it('renders the players notice without a status role', () => {
  render(
    <OnlineLobbyNotice kind="players" message="Aucun joueur disponible." />,
  )

  const notice = screen.getByText('Aucun joueur disponible.')

  expect(notice).toBeInTheDocument()
  expect(notice).toHaveAttribute('data-no-players')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})

it('renders the scenarios loading notice as a status', () => {
  render(
    <OnlineLobbyNotice
      kind="scenarios"
      message="Chargement des scénarios en ligne…"
    />,
  )

  const status = screen.getByRole('status')

  expect(status).toHaveTextContent('Chargement des scénarios en ligne…')
  expect(status).toHaveAttribute('data-online-scenario-loading')
})
