import { expect, fn } from 'storybook/test'
import { LaunchFailure } from './LaunchFailure'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Accueil/Lancement en échec',
  component: LaunchFailure,
  args: {
    title: 'Les options de partie ne se sont pas ouvertes',
    message: 'Le jeu ne répond pas. Redémarre pour réessayer.',
    restartLabel: 'Redémarrer et réessayer',
    restarting: false,
    onRestart: fn(),
  },
} satisfies Meta<typeof LaunchFailure>

export default meta

type Story = StoryObj<typeof meta>

const restartGame: Story['play'] = async ({
  args: { onRestart, restartLabel },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: restartLabel }))

  await expect(onRestart).toHaveBeenCalledOnce()
}

export const Echec: Story = { play: restartGame }
