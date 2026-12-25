import { render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../../browser/locale-state.mjs'
import { AutosaveDeletionContainer } from './AutosaveDeletionContainer'

beforeEach(() => {
  localeSession.language = 'en'
})

it('deletes the autosave after one confirmation', async () => {
  const user = userEvent.setup()
  const onDelete = vi.fn().mockResolvedValue(undefined)
  const onDeleting = vi.fn()

  render(
    <AutosaveDeletionContainer
      root={document.body}
      available
      deleting={false}
      onDelete={onDelete}
      onDeleting={onDeleting}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Delete autosave' }))

  expect(onDelete).not.toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: 'Delete' }))

  expect(onDelete).toHaveBeenCalledOnce()
  expect(onDeleting).toHaveBeenCalledExactlyOnceWith(true)
})

it('keeps the autosave when the player cancels', async () => {
  const user = userEvent.setup()
  const onDelete = vi.fn()

  render(
    <AutosaveDeletionContainer
      root={document.body}
      available
      deleting={false}
      onDelete={onDelete}
      onDeleting={vi.fn()}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Delete autosave' }))
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { hidden: true }),
    ).not.toBeInTheDocument(),
  )

  expect(onDelete).not.toHaveBeenCalled()
})

it('explains a deletion that failed and gives the screen back', async () => {
  const user = userEvent.setup()
  const onDeleting = vi.fn()

  render(
    <AutosaveDeletionContainer
      root={document.body}
      available
      deleting={false}
      onDelete={vi.fn().mockRejectedValue(new Error('Storage write failed'))}
      onDeleting={onDeleting}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Delete autosave' }))
  await user.click(screen.getByRole('button', { name: 'Delete' }))

  expect(
    await screen.findByText('Could not delete this autosave.'),
  ).toBeInTheDocument()
  expect(onDeleting).toHaveBeenLastCalledWith(false)

  await user.click(await screen.findByRole('button', { name: 'Close' }))
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { hidden: true }),
    ).not.toBeInTheDocument(),
  )
})

it('hides the deletion for any other save', () => {
  render(
    <AutosaveDeletionContainer
      root={document.body}
      available={false}
      deleting={false}
      onDelete={vi.fn()}
      onDeleting={vi.fn()}
    />,
  )

  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})
