import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CalendarRecruitCue } from './CalendarRecruitCue'

function isRecruitCue(element: Element): boolean {
  return element.classList.contains('calendar-recruit-cue')
}

it('shows and updates the recruitment cue', () => {
  const firstProps = { label: 'Recrues', daysLabel: '2 jours' }
  const updatedProps = { label: 'Recrutement', daysLabel: '1 jour' }

  const { rerender } = render(<CalendarRecruitCue {...firstProps} />)
  const firstLabel = screen.getByText(firstProps.label)
  const firstDays = screen.getByText(firstProps.daysLabel)
  const notice = screen.getAllByRole('generic').find(isRecruitCue)

  expect(notice).toBeDefined()
  expect(notice).toHaveClass('calendar-recruit-cue')
  expect(firstLabel).toHaveAttribute('data-recruit-label')
  expect(firstDays).toHaveAttribute('data-recruit-days')
  expect(notice).toContainElement(firstLabel)
  expect(notice).toContainElement(firstDays)

  rerender(<CalendarRecruitCue {...updatedProps} />)

  const updatedLabel = screen.getByText(updatedProps.label)
  const updatedDays = screen.getByText(updatedProps.daysLabel)
  const oldLabel = screen.queryByText(firstProps.label)
  const oldDays = screen.queryByText(firstProps.daysLabel)

  expect(updatedLabel).toHaveAttribute('data-recruit-label')
  expect(updatedDays).toHaveAttribute('data-recruit-days')
  expect(oldLabel).not.toBeInTheDocument()
  expect(oldDays).not.toBeInTheDocument()
})
