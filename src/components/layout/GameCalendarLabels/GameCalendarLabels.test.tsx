import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { GameCalendarLabels } from './GameCalendarLabels'

it('presents the date alongside the recruitment countdown', () => {
  render(
    <GameCalendarLabels
      compactDate="7J 2S 1M"
      label="Recrues"
      daysLabel="1 j"
    />,
  )

  expect(screen.getByText('7J 2S 1M')).toBeInTheDocument()
  expect(screen.getByText('Recrues')).toBeInTheDocument()
  expect(screen.getByText('1 j')).toBeInTheDocument()
})
