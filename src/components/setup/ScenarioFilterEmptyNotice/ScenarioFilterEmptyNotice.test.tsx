import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ScenarioFilterEmptyNotice } from './ScenarioFilterEmptyNotice'

it('affiche le message exact dans un paragraphe', () => {
  const message = 'Aucun résultat pour « "<jeu>" »'

  render(<ScenarioFilterEmptyNotice message={message} />)

  const paragraph = screen.getByText(message)

  expect(paragraph).toBeInTheDocument()
  expect(paragraph.tagName).toBe('P')
  expect(paragraph).toHaveClass('lobby-picker-empty')
})
