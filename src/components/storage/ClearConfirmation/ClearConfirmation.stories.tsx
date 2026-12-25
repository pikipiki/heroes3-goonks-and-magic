import { expect, fn } from 'storybook/test'
import { ClearConfirmation } from './ClearConfirmation'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Stockage/Confirmation de suppression',
  component: ClearConfirmation,
  args: {
    question: 'Supprimer les fichiers téléchargés de Heroes Goonk ?',
    promise: 'Les sauvegardes sont conservées.',
    confirmLabel: 'Oui, supprimer les fichiers du jeu',
    cancelLabel: 'Annuler',
    disabled: false,
    onConfirm: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof ClearConfirmation>

export default meta

type Story = StoryObj<typeof meta>

const answer: Story['play'] = async ({
  args: { cancelLabel, confirmLabel, onCancel, onConfirm },
  canvas,
  userEvent,
}) => {
  const confirm = canvas.getByRole('button', { name: confirmLabel })

  await expect(confirm).toHaveFocus()

  await userEvent.click(confirm)
  await userEvent.click(canvas.getByRole('button', { name: cancelLabel }))

  await expect(onConfirm).toHaveBeenCalledOnce()
  await expect(onCancel).toHaveBeenCalledOnce()
}

const findBlocked: Story['play'] = async ({
  args: { cancelLabel, confirmLabel },
  canvas,
}) => {
  await expect(
    canvas.getByRole('button', { name: confirmLabel }),
  ).toBeDisabled()
  await expect(canvas.getByRole('button', { name: cancelLabel })).toBeDisabled()
}

export const Question: Story = { play: answer }

export const Suppression: Story = {
  args: { disabled: true },
  play: findBlocked,
}
