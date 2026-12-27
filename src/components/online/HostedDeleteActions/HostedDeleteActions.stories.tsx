import { expect, fn } from 'storybook/test'
import { HostedDeleteActions } from './HostedDeleteActions'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'En ligne/Actions de suppression',
  component: HostedDeleteActions,
  args: {
    cancelLabel: 'Cancel',
    confirmLabel: 'Delete',
    busy: false,
    onCancel: fn(),
    onConfirm: fn(),
  },
} satisfies Meta<typeof HostedDeleteActions>

export default META

type Story = StoryObj<typeof META>

const runActions: Story['play'] = async ({
  args: { cancelLabel, confirmLabel, onCancel, onConfirm },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: cancelLabel }))
  await userEvent.click(canvas.getByRole('button', { name: confirmLabel }))

  await expect(onCancel).toHaveBeenCalledOnce()
  await expect(onConfirm).toHaveBeenCalledOnce()
}

export const Actions: Story = { play: runActions }

const runBusy: Story['play'] = async ({ canvas }) => {
  const cancelButton = canvas.getByRole('button', { name: 'Cancel' })
  const confirmButton = canvas.getByRole('button', { name: 'Delete' })

  await expect(cancelButton).toBeDisabled()
  await expect(confirmButton).toBeDisabled()
}

export const Busy: Story = {
  args: { busy: true },
  play: runBusy,
}
