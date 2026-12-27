import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import { HeroCampaignEffects } from './HeroCampaignEffects'

const TITLE = 'Effets de campagne'
const EFFECTS: readonly { key: string; label: string }[] = [
  { key: 'attack', label: 'Attaque +1' },
  { key: 'defense', label: 'Défense +1' },
]

test('affiche le titre et les effets dans l’ordre', () => {
  render(<HeroCampaignEffects title={TITLE} effects={EFFECTS} />)

  const heading = screen.getByRole('heading', { level: 3, name: TITLE })
  const entries = screen.getAllByRole('listitem')

  expect(heading).toBeInTheDocument()
  expect(entries.map((entry) => entry.textContent)).toEqual([
    'Attaque +1',
    'Défense +1',
  ])
})
