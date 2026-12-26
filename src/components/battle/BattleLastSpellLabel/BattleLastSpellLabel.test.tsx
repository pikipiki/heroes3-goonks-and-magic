import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { BattleLastSpellLabel } from './BattleLastSpellLabel'

it('shows the last spell label and name', () => {
  const label = 'Dernier sort'
  const spellName = 'Boule de feu'
  const fullText = 'Dernier sort : Boule de feu'

  render(<BattleLastSpellLabel label={label} spellName={spellName} />)

  const status = screen.getByRole('status')
  const labelNode = screen.getByText('Dernier sort :')
  const spellNode = screen.getByText(spellName)

  expect(status).toBeVisible()
  expect(status).toHaveTextContent(fullText)
  expect(labelNode).toBeVisible()
  expect(spellNode).toBeVisible()
  expect(spellNode).toHaveAttribute('data-last-spell-name')
})
