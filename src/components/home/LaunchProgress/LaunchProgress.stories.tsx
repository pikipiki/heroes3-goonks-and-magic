import { expect } from 'storybook/test'
import { LaunchProgress } from './LaunchProgress'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Accueil/Lancement en cours',
  component: LaunchProgress,
  args: {
    message: 'Ouverture des options de partie…',
    progressLabel: 'Ouverture des options de partie',
  },
} satisfies Meta<typeof LaunchProgress>

export default meta

type Story = StoryObj<typeof meta>

const readProgress: Story['play'] = async ({
  args: { progressLabel },
  canvas,
}) => {
  await expect(canvas.getByRole('progressbar')).toHaveAccessibleName(
    progressLabel,
  )
}

export const EnCours: Story = { play: readProgress }
