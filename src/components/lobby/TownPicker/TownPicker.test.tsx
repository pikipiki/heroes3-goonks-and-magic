import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { TownPicker } from './TownPicker'

const LABELS = { title: 'Your castle', close: 'Close', back: 'Back' }

const CASTLE = {
  id: 0,
  name: 'Castle',
  backdrop: './web/h3-theme/lobby/castle.webp',
  crest: './web/town/castle/structures/castle.webp',
}

const CONFLUX = { id: 8, name: 'Conflux', backdrop: null, crest: null }

it('starts on the chosen castle and returns another one', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  render(
    <TownPicker
      open
      container={document.body}
      labels={LABELS}
      towns={[CASTLE, CONFLUX]}
      chosen={8}
      onChoose={onChoose}
      onClose={vi.fn()}
    />,
  )

  const conflux = screen.getByRole('button', { name: 'Conflux', pressed: true })

  expect(conflux).toHaveFocus()

  await user.click(screen.getByRole('button', { name: 'Castle' }))

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(0)
})
