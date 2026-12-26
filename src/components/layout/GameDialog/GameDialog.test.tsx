import { render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { GameDialog } from './GameDialog'
import type { ReactNode } from 'react'

it('closes with Escape and stays open when its surroundings are pressed', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()

  render(
    <GameDialog
      open
      container={document.body}
      labelledBy="title"
      onClose={onClose}
    >
      <h2 id="title">Saved game</h2>
    </GameDialog>,
  )

  const dialog = screen.getByRole('dialog', { name: 'Saved game' })

  for (const surrounding of screen.getAllByRole('presentation')) {
    await user.click(surrounding)
  }

  expect(onClose).not.toHaveBeenCalled()
  expect(dialog).toBeVisible()

  await user.keyboard('{Escape}')

  expect(onClose).toHaveBeenCalledOnce()
})

it('makes the dialog inert during closing and reports when it has closed', async () => {
  const onClosed = vi.fn()

  const { rerender } = render(
    <GameDialog
      open
      container={document.body}
      labelledBy="title"
      onClose={vi.fn()}
      onClosed={onClosed}
    >
      <h2 id="title">Saved game</h2>
    </GameDialog>,
  )

  const [dialogRoot] = screen.getAllByRole('presentation')

  expect(dialogRoot).not.toHaveAttribute('inert')

  rerender(
    <GameDialog
      open={false}
      container={document.body}
      labelledBy="title"
      onClose={vi.fn()}
      onClosed={onClosed}
    >
      <h2 id="title">Saved game</h2>
    </GameDialog>,
  )

  expect(dialogRoot).toHaveAttribute('inert')
  expect(onClosed).not.toHaveBeenCalled()

  await waitFor(() => expect(onClosed).toHaveBeenCalledOnce())

  expect(dialogRoot).not.toBeInTheDocument()
  expect(screen.queryByRole('dialog', { hidden: true })).not.toBeInTheDocument()
})

it('starts afresh when it opens again before its closing has ended', () => {
  function dialog(open: boolean): ReactNode {
    return (
      <GameDialog
        open={open}
        container={document.body}
        labelledBy="title"
        onClose={vi.fn()}
      >
        <h2 id="title">Saved game</h2>
      </GameDialog>
    )
  }

  const { rerender } = render(dialog(true))
  const first = screen.getByRole('dialog', { name: 'Saved game' })

  rerender(dialog(false))
  rerender(dialog(true))

  expect(screen.getByRole('dialog', { name: 'Saved game' })).not.toBe(first)
  expect(first).not.toBeInTheDocument()
})

it('keeps its keys away from the game when it is isolated', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  const heard = vi.fn()

  window.addEventListener('keydown', heard)

  render(
    <GameDialog
      open
      isolated
      container={document.body}
      labelledBy="title"
      onClose={onClose}
    >
      <h2 id="title">Game menu</h2>
    </GameDialog>,
  )

  await user.keyboard('a')
  await user.keyboard('{Escape}')
  window.removeEventListener('keydown', heard)

  expect(heard).not.toHaveBeenCalled()
  expect(onClose).toHaveBeenCalledOnce()
})
