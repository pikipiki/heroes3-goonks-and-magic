import { expect, fn, screen, waitFor } from 'storybook/test'
import { PickerDialog } from './PickerDialog'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Préparation/Fenêtre de choix',
  component: PickerDialog,
  args: {
    open: true,
    container: document.body,
    kind: 'castle',
    labels: { title: 'Ton château', close: 'Fermer', back: 'Retour' },
    children: 'Aucun choix correspondant.',
    onClose: fn(),
  },
} satisfies Meta<typeof PickerDialog>

export default meta

type Story = StoryObj<typeof meta>

const closeWindow: Story['play'] = async ({ args: { onClose }, userEvent }) => {
  const dialog = screen.getByRole('dialog', { name: 'Ton château' })

  await waitFor(() => expect(dialog).toBeVisible())

  await userEvent.click(screen.getByRole('button', { name: 'Retour' }))

  await expect(onClose).toHaveBeenCalledOnce()
}

export const Ouverte: Story = { play: closeWindow }
