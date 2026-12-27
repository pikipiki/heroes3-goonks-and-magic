import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ExchangeSummaryStatus } from './ExchangeSummaryStatus'

it('shows the populated exchange summary', () => {
  render(
    <ExchangeSummaryStatus
      titleLabel="Épée longue × 1"
      descriptionLabel="Une lame fiable."
      route={<span>Héros A → Héros B</span>}
      statusLabel="Sélectionnez une cible."
    />,
  )

  expect(
    screen.getByRole('heading', { level: 3, name: 'Épée longue × 1' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Héros A → Héros B')).toBeInTheDocument()
  expect(screen.getByText('Sélectionnez une cible.')).toBeInTheDocument()
  expect(screen.getByText('Une lame fiable.')).toHaveClass(
    'exchange-description',
  )
})

it('omits the optional title and description', () => {
  render(
    <ExchangeSummaryStatus
      route={<span>Héros A → Héros B</span>}
      statusLabel="Aucune sélection."
    />,
  )

  expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument()
  expect(screen.queryByText('Une lame fiable.')).not.toBeInTheDocument()
  expect(screen.getByText('Héros A → Héros B')).toBeInTheDocument()
  expect(screen.getByText('Aucune sélection.')).toBeInTheDocument()
})
