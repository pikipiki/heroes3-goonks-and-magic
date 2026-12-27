import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HostedCastleChoiceCopy } from './HostedCastleChoiceCopy'

it('shows the name and selected mark', () => {
  const name = 'Château rouge'
  const selectedMark = '✓'

  render(<HostedCastleChoiceCopy name={name} selectedMark={selectedMark} />)

  expect(screen.getByText(name)).toBeInTheDocument()
  expect(screen.getByText(selectedMark)).toHaveAttribute('aria-hidden', 'true')
})

it('keeps the mark empty without selection', () => {
  const name = 'Château bleu'

  render(<HostedCastleChoiceCopy name={name} selectedMark={null} />)

  expect(screen.getByText(name)).toBeInTheDocument()
  expect(screen.queryByText('✓')).not.toBeInTheDocument()
})
