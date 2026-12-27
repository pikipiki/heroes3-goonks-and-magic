import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CommanderSummarySpeed } from './CommanderSummarySpeed'

it('renders the supplied speed and its accessible label', () => {
  const speedText = '➟ 12'
  const speedLabel = 'Speed: 12'

  render(
    <CommanderSummarySpeed speedText={speedText} speedLabel={speedLabel} />,
  )

  expect(screen.getByText(speedText)).toBeInTheDocument()
  expect(screen.getByLabelText(speedLabel)).toBeInTheDocument()
})
