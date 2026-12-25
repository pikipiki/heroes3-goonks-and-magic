import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { PromptDialog } from './PromptDialog'

it('asks a question and reports each answer', async () => {
  const user = userEvent.setup()
  const onConfirm = vi.fn()
  const onCancel = vi.fn()

  render(
    <PromptDialog
      open
      container={document.body}
      title="Autosave"
      message="Delete this autosave?"
      confirmLabel="Delete"
      cancelLabel="Cancel"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  )

  expect(screen.getByRole('dialog', { name: 'Autosave' })).toHaveTextContent(
    'Delete this autosave?',
  )

  await user.click(screen.getByRole('button', { name: 'Cancel' }))

  expect(onCancel).toHaveBeenCalledOnce()
  expect(onConfirm).not.toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: 'Delete' }))

  expect(onConfirm).toHaveBeenCalledOnce()
})

it('offers a single answer to a notice', () => {
  render(
    <PromptDialog
      open
      container={document.body}
      title="Autosave"
      message="Could not delete this autosave."
      confirmLabel="Close"
      onConfirm={vi.fn()}
      onCancel={vi.fn()}
    />,
  )

  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
})
