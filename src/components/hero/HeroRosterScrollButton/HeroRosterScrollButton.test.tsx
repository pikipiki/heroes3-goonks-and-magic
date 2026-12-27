import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HeroRosterScrollButton } from './HeroRosterScrollButton'

const PREVIOUS_LABEL = 'Héros précédents'
const NEXT_LABEL = 'Héros suivants'

it('renders the previous scroll control', () => {
  render(
    <HeroRosterScrollButton
      label={PREVIOUS_LABEL}
      direction={-1}
      disabled={false}
    />,
  )

  const previousButton = screen.getByRole('button', {
    name: PREVIOUS_LABEL,
  })

  expect(previousButton).toHaveTextContent('‹')
  expect(previousButton).toHaveAttribute('data-hero-scroll', '-1')
})

it('renders the next scroll control', () => {
  render(
    <HeroRosterScrollButton
      label={NEXT_LABEL}
      direction={1}
      disabled={false}
    />,
  )

  const nextButton = screen.getByRole('button', { name: NEXT_LABEL })

  expect(nextButton).toHaveTextContent('›')
  expect(nextButton).toHaveAttribute('data-hero-scroll', '1')
})

it('disables the scroll control', () => {
  render(<HeroRosterScrollButton label={NEXT_LABEL} direction={1} disabled />)

  expect(screen.getByRole('button', { name: NEXT_LABEL })).toBeDisabled()
})
