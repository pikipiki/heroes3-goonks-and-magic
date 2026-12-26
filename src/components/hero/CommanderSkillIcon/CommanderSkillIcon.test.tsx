import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CommanderSkillIcon } from './CommanderSkillIcon'

it('renders the decorative commander skill icon', () => {
  const artworkUrl = '/assets/commander-skill.svg'

  render(<CommanderSkillIcon artworkUrl={artworkUrl} />)

  expect(screen.getByAltText('')).toHaveAttribute('src', artworkUrl)
  expect(screen.getByAltText('')).toHaveAttribute('width', '20')
})
