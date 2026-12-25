import { expect, fn } from 'storybook/test'
import { BonusChoices } from './BonusChoices'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Campagne/Bonus de départ',
  component: BonusChoices,
  args: {
    choices: [
      { id: 0, label: '14 Piquiers' },
      { id: 1, label: '10 Bois' },
    ],
    chosen: 0,
    onChoose: fn(),
  },
} satisfies Meta<typeof BonusChoices>

export default meta

type Story = StoryObj<typeof meta>

const chooseWood: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: '10 Bois' }))

  await expect(onChoose).toHaveBeenCalledWith(1)
}

export const Choix: Story = { play: chooseWood }
