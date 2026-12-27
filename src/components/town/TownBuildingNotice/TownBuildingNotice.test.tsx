import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TownBuildingNotice } from './TownBuildingNotice'

it('renders a building notice as a paragraph', () => {
  const message = 'Aucun bâtiment construit.'

  render(<TownBuildingNotice message={message} />)

  const notice = screen.getByText(message)

  expect(notice).toBeInTheDocument()
  expect(notice.tagName).toBe('P')
  expect(notice).toHaveTextContent(message)
})
