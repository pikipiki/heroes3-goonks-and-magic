import { expect, fn } from 'storybook/test'
import { TemporaryBootFailure } from './TemporaryBootFailure'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Chargement/Échec temporaire',
  component: TemporaryBootFailure,
  args: {
    message: 'Le chargement temporaire a échoué.',
    retryLabel: 'Réessayer',
    onRetry: fn(),
  },
} satisfies Meta<typeof TemporaryBootFailure>

export default META

type Story = StoryObj<typeof META>

const retryFailure: Story['play'] = async ({
  args: { onRetry, retryLabel },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: retryLabel }))

  await expect(onRetry).toHaveBeenCalledOnce()
}

export const ÉchecTemporaire: Story = { play: retryFailure }
