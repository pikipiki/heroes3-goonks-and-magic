import { expect, fn, screen, waitFor } from 'storybook/test'
import { GameDialog } from './GameDialog'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Mise en page/Fenêtre du jeu',
  component: GameDialog,
  args: {
    open: true,
    container: document.body,
    labelledBy: 'dialog-title',
    fitted: true,
    children: <h2 id="dialog-title">Partie sauvegardée</h2>,
    onClose: fn(),
  },
} satisfies Meta<typeof GameDialog>

export default meta

type Story = StoryObj<typeof meta>

const closeWithEscape: Story['play'] = async ({
  args: { onClose },
  userEvent,
}) => {
  const dialog = screen.getByRole('dialog', { name: 'Partie sauvegardée' })

  await waitFor(() => expect(dialog).toBeVisible())

  await userEvent.keyboard('{Escape}')

  await expect(onClose).toHaveBeenCalledOnce()
}

export const Ouverte: Story = { play: closeWithEscape }
