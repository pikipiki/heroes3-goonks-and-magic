import { expect, fn } from 'storybook/test'
import { BatchActions } from './BatchActions'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Recrutement/Actions du lot',
  component: BatchActions,
  args: {
    primary: { label: 'Tout recruter', busy: false },
    cancelLabel: 'Annuler',
    onPrimary: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof BatchActions>

export default meta

type Story = StoryObj<typeof meta>

const answer: Story['play'] = async ({
  args: { onCancel, onPrimary },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Tout recruter' }))
  await userEvent.click(canvas.getByRole('button', { name: 'Annuler' }))

  await expect(onPrimary).toHaveBeenCalledOnce()
  await expect(onCancel).toHaveBeenCalledOnce()
}

const findBusy: Story['play'] = async ({ canvas }) => {
  await expect(
    canvas.getByRole('button', { name: 'Recrutement…' }),
  ).toBeDisabled()
}

export const Question: Story = { play: answer }

export const EnAttente: Story = {
  args: { primary: { label: 'Recrutement…', busy: true } },
  play: findBusy,
}
