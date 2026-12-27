import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { RecruitVariantCaption } from './RecruitVariantCaption'

it('shows the creature name and the rank when provided', () => {
  render(<RecruitVariantCaption creatureName="Gobelin" rankLabel="II" />)

  expect(screen.getByText('Gobelin')).toHaveClass('variant-name')
  expect(screen.getByText('II')).toHaveClass('variant-rank')
})

it('shows only the creature name when the rank is absent', () => {
  render(<RecruitVariantCaption creatureName="Gobelin" rankLabel={undefined} />)

  expect(screen.getByText('Gobelin')).toBeInTheDocument()
  expect(screen.queryByText('II')).not.toBeInTheDocument()
})
