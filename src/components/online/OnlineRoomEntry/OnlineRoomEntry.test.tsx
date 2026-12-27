import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { OnlineRoomEntry } from './OnlineRoomEntry'

import type {
  OnlineRoomChoiceSection,
  OnlineRoomEntryProps,
} from './OnlineRoomEntry.types'

const POPULATED_SECTION: OnlineRoomChoiceSection = {
  heading: 'Actions disponibles',
  layout: 'room-entry__actions',
  actions: [
    {
      label: 'Entrer',
      action: 'enter',
      identifier: 'room-one',
      primary: true,
      disabled: true,
      pressed: true,
    },
    {
      label: 'Observer',
      action: 'watch',
      disabled: false,
      pressed: false,
    },
  ],
}

it('renders populated and empty sections and both preview states', (): void => {
  const initialProps: OnlineRoomEntryProps = {
    sections: [
      POPULATED_SECTION,
      {
        heading: 'Section vide',
        layout: 'room-entry__empty',
        actions: [],
        emptyLabel: 'Aucune action disponible.',
      },
    ],
    preview: {
      heading: 'Aperçu de la salle',
      summary: 'Résumé de la salle',
      status: 'Prêt',
    },
  }

  const { rerender } = render(<OnlineRoomEntry {...initialProps} />)
  const primaryAction = screen.getByRole('button', { name: 'Entrer' })
  const secondaryAction = screen.getByRole('button', { name: 'Observer' })

  expect(primaryAction).toHaveClass('primary', 'MuiButton-contained')
  expect(primaryAction).toBeDisabled()
  expect(primaryAction).toHaveAttribute('type', 'button')
  expect(primaryAction).toHaveAttribute('data-mui-component', 'Button')
  expect(primaryAction).toHaveAttribute('data-room-action', 'enter')
  expect(primaryAction).toHaveAttribute('data-room-id', 'room-one')
  expect(primaryAction).toHaveAttribute('aria-pressed', 'true')
  expect(secondaryAction).not.toHaveClass('primary')
  expect(secondaryAction).toHaveClass('MuiButton-outlined')
  expect(secondaryAction).toBeEnabled()
  expect(secondaryAction).not.toHaveAttribute('data-room-id')
  expect(secondaryAction).toHaveAttribute('aria-pressed', 'false')
  expect(screen.getByText('Aucune action disponible.')).toBeInTheDocument()
  expect(
    screen.getByRole('heading', { name: 'Aperçu de la salle', level: 3 }),
  ).toBeVisible()
  expect(screen.getByText('Résumé de la salle')).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Prêt')

  const previewlessProps: OnlineRoomEntryProps = {
    sections: [
      POPULATED_SECTION,
      {
        heading: 'Section vide',
        layout: 'room-entry__empty',
        actions: [],
      },
    ],
    preview: null,
  }

  rerender(<OnlineRoomEntry {...previewlessProps} />)

  expect(
    screen.getByRole('heading', { name: 'Section vide', level: 3 }),
  ).toBeInTheDocument()
  expect(
    screen.queryByText('Aucune action disponible.'),
  ).not.toBeInTheDocument()
  expect(
    screen.queryByRole('heading', { name: 'Aperçu de la salle' }),
  ).not.toBeInTheDocument()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})
