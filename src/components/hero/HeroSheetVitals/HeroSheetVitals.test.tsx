import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { HeroSheetVitals } from './HeroSheetVitals'

it('renders zero icon and optional experience, then clears them', () => {
  const { rerender } = render(
    <HeroSheetVitals
      mana={{ text: 'Mana', iconIndex: 0 }}
      experience={{ text: 'Experience' }}
    />,
  )

  const mana = screen.getByText('Mana')
  const experience = screen.getByText('Experience')

  expect(mana).toHaveTextContent(/^Mana$/)
  expect(experience).toHaveTextContent(/^Experience$/)
  expect(screen.queryByRole('img')).not.toBeInTheDocument()

  rerender(<HeroSheetVitals mana={{ text: 'Mana' }} />)

  expect(screen.queryByText('Experience')).not.toBeInTheDocument()
  expect(screen.getByText('Mana')).toBeVisible()
})
