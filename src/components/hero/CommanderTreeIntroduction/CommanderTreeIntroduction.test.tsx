import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CommanderTreeIntroduction } from './CommanderTreeIntroduction'

it('renders the prelocalized introduction in the tree intro paragraph', () => {
  const introduction = 'Présentation déjà traduite pour l’arbre.'

  render(<CommanderTreeIntroduction introduction={introduction} />)

  const paragraph = screen.getByRole('paragraph')

  expect(paragraph.tagName).toBe('P')
  expect(paragraph).toHaveClass('tree-intro')
  expect(paragraph).toHaveTextContent(introduction)
})
