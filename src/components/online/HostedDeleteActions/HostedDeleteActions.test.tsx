import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { HostedDeleteActions } from './HostedDeleteActions'

const CANCEL_LABEL = 'Cancel'
const CONFIRM_LABEL = 'Delete'

it('calls onCancel from the cancel button', async () => {
  const onCancel = vi.fn()
  const onConfirm = vi.fn()
  const user = userEvent.setup()

  render(
    <HostedDeleteActions
      cancelLabel={CANCEL_LABEL}
      confirmLabel={CONFIRM_LABEL}
      busy={false}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />,
  )
  await user.click(screen.getByRole('button', { name: CANCEL_LABEL }))

  expect(onCancel).toHaveBeenCalledOnce()
  expect(onConfirm).not.toHaveBeenCalled()
})

it('calls onConfirm from the confirm button', async () => {
  const onCancel = vi.fn()
  const onConfirm = vi.fn()
  const user = userEvent.setup()

  render(
    <HostedDeleteActions
      cancelLabel={CANCEL_LABEL}
      confirmLabel={CONFIRM_LABEL}
      busy={false}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />,
  )
  await user.click(screen.getByRole('button', { name: CONFIRM_LABEL }))

  expect(onCancel).not.toHaveBeenCalled()
  expect(onConfirm).toHaveBeenCalledOnce()
})

it('disables both actions while busy', () => {
  const onCancel = vi.fn()
  const onConfirm = vi.fn()

  render(
    <HostedDeleteActions
      cancelLabel={CANCEL_LABEL}
      confirmLabel={CONFIRM_LABEL}
      busy
      onCancel={onCancel}
      onConfirm={onConfirm}
    />,
  )

  expect(screen.getByRole('button', { name: CANCEL_LABEL })).toBeDisabled()
  expect(screen.getByRole('button', { name: CONFIRM_LABEL })).toBeDisabled()
  expect(onCancel).not.toHaveBeenCalled()
  expect(onConfirm).not.toHaveBeenCalled()
})
