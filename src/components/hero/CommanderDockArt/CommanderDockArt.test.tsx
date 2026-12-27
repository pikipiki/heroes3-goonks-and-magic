import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { CommanderDockArt } from './CommanderDockArt'

it('renders the fallback image by empty alt text', (): void => {
  const source = '/commander.svg'

  render(<CommanderDockArt kind="fallback" source={source} />)

  const image = screen.getByAltText('')

  expect(image).toHaveAttribute('src', source)
})

it('does not render a fallback image when the native atlas supplies the icon', () => {
  render(<CommanderDockArt kind="atlas" index={0} />)

  expect(screen.queryByAltText('')).not.toBeInTheDocument()
})
