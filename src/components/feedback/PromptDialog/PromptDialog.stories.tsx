import { expect, fn, screen, waitFor } from 'storybook/test'
import { PromptDialog } from './PromptDialog'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Messages/Question',
  component: PromptDialog,
  args: {
    open: true,
    container: document.body,
    title: 'Sauvegarde automatique',
    message: 'Supprimer cette sauvegarde automatique ?',
    confirmLabel: 'Supprimer',
    cancelLabel: 'Annuler',
    onConfirm: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof PromptDialog>

export default meta

type Story = StoryObj<typeof meta>

const confirmQuestion: Story['play'] = async ({
  args: { confirmLabel, onConfirm },
  userEvent,
}) => {
  await userEvent.click(screen.getByRole('button', { name: confirmLabel }))

  await expect(onConfirm).toHaveBeenCalledOnce()
}

const findSingleAnswer: Story['play'] = async ({ args: { confirmLabel } }) => {
  const answer = screen.getByRole('button', { name: confirmLabel })

  await waitFor(() => expect(answer).toBeVisible())

  await expect(screen.getAllByRole('button')).toEqual([answer])
}

export const Confirmation: Story = { play: confirmQuestion }

export const Avis: Story = {
  args: {
    message: 'Impossible de supprimer cette sauvegarde.',
    confirmLabel: 'Fermer',
    cancelLabel: '',
  },
  play: findSingleAnswer,
}
