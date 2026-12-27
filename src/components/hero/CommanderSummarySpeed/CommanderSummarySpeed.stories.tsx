import { expect } from 'storybook/test'
import { CommanderSummarySpeed } from './CommanderSummarySpeed'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Résumé du commandant/Vitesse',
  component: CommanderSummarySpeed,
  args: {
    speedText: '➟ 12',
    speedLabel: 'Speed: 12',
  },
} satisfies Meta<typeof CommanderSummarySpeed>

export default META

type Story = StoryObj<typeof META>

const playSpeed: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText('➟ 12')).toBeInTheDocument()
  await expect(canvas.getByLabelText('Speed: 12')).toBeInTheDocument()
}

export const Default: Story = { play: playSpeed }
