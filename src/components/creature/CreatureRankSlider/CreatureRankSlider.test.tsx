import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CreatureRankSlider } from './CreatureRankSlider'

it('shows rank marks and lets the parent choose the next rank', async () => {
  const onRankChange = vi.fn()
  const player = userEvent.setup()

  render(
    <CreatureRankSlider
      accessibleLabel="Rank to preview"
      maximumRank={10}
      rank={2}
      onRankChange={onRankChange}
    />,
  )
  await player.tab()

  expect(screen.getByRole('slider', { name: 'Rank to preview' })).toHaveFocus()
  expect(screen.getByText('0')).toBeInTheDocument()
  expect(screen.getByText('10')).toBeInTheDocument()

  await player.keyboard('{ArrowRight}')

  expect(onRankChange).toHaveBeenCalledWith(3)
  expect(screen.getByRole('slider')).toHaveValue('2')
})
