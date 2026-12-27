import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { PurchaseRecruitCalendar } from './PurchaseRecruitCalendar'

it('renders the supplied recruitment labels', () => {
  const recruitsLabel = 'Recrues'
  const daysLabel = '12 j'

  render(
    <PurchaseRecruitCalendar
      recruitsLabel={recruitsLabel}
      daysLabel={daysLabel}
    />,
  )

  expect(screen.getByText(recruitsLabel)).toHaveClass('ui-header-recruits')
  expect(screen.getByText(daysLabel)).toHaveClass('ui-header-days')
})

it('renders another pair of translated labels', () => {
  const recruitsLabel = 'Recruits'
  const daysLabel = '7d'

  render(
    <PurchaseRecruitCalendar
      recruitsLabel={recruitsLabel}
      daysLabel={daysLabel}
    />,
  )

  expect(screen.getByText(recruitsLabel)).toBeInTheDocument()
  expect(screen.getByText(daysLabel)).toBeInTheDocument()
})
