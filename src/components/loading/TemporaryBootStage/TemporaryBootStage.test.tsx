import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TemporaryBootStage } from './TemporaryBootStage'

const CONTENT = {
  stepLabel: 'Étape 1 sur 2',
  title: 'Chargement du moteur en mode temporaire…',
  detail: 'Téléchargement en cours.',
  note: 'Ce premier chargement peut prendre un moment.',
}

it('shows an indeterminate progress when no value is given', () => {
  render(<TemporaryBootStage {...CONTENT} progressValue={undefined} />)

  const progress = screen.getByRole('progressbar', { name: CONTENT.title })

  expect(screen.getByText(CONTENT.stepLabel)).toHaveClass('temporary-boot-step')
  expect(progress).not.toHaveAttribute('aria-valuenow')
  expect(screen.getByText(CONTENT.detail)).toHaveClass('temporary-boot-detail')
  expect(screen.getByText(CONTENT.detail)).toHaveAttribute(
    'aria-live',
    'polite',
  )
  expect(screen.getByText(CONTENT.note)).toBeInTheDocument()
})

it('renders a known zero progress value', () => {
  render(<TemporaryBootStage {...CONTENT} progressValue={0} />)

  expect(
    screen.getByRole('progressbar', { name: CONTENT.title }),
  ).toHaveAttribute('aria-valuenow', '0')
})
