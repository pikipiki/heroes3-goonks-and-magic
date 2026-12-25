import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { GamePicture } from './GamePicture'

it('shows a picture without a name of its own', () => {
  const { rerender } = render(
    <GamePicture source="./guild.png" className="title-art" />,
  )

  expect(screen.getByAltText('')).toHaveClass('title-art')

  rerender(<GamePicture source={undefined} />)

  expect(screen.queryByAltText('')).not.toBeInTheDocument()
})
