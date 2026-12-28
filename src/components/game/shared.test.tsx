import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Empty, GameUIProvider, Heading, useGameText } from './shared'

import type { ReactElement } from 'react'

function GameTextProbe(): ReactElement {
  const translate = useGameText()

  return <Heading>{translate('Texte français', 'English text')}</Heading>
}

it('preserves the game locale for callers and dictionary messages', () => {
  const { rerender } = render(
    <GameUIProvider language="en">
      <GameTextProbe />
    </GameUIProvider>,
  )

  expect(
    screen.getByRole('heading', { name: 'English text' }),
  ).toBeInTheDocument()

  rerender(
    <GameUIProvider>
      <GameTextProbe />
      <Empty />
    </GameUIProvider>,
  )

  expect(
    screen.getByRole('heading', { name: 'Texte français' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Aucun élément disponible.',
  )
})
