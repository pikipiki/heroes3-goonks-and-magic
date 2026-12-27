import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HostedCastleCardCopy } from './HostedCastleCardCopy'

it('présente les trois textes de la carte', () => {
  const caption = 'Faction de départ'
  const factionName = 'Rouge'
  const actionLabel = 'Choisir le château ›'

  render(
    <HostedCastleCardCopy
      caption={caption}
      factionName={factionName}
      actionLabel={actionLabel}
    />,
  )

  expect(screen.getByText(caption)).toBeInTheDocument()
  expect(screen.getByText(factionName)).toBeInTheDocument()
  expect(screen.getByText(actionLabel)).toBeInTheDocument()
})
