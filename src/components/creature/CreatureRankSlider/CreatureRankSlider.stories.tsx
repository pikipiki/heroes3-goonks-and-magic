import { expect, fn } from 'storybook/test'
import { CreatureRankSlider } from './CreatureRankSlider'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Créatures/Curseur de rang',
  component: CreatureRankSlider,
  args: {
    accessibleLabel: 'Rang à prévisualiser',
    maximumRank: 10,
    rank: 2,
    onRankChange: fn(),
  },
} satisfies Meta<typeof CreatureRankSlider>

export default META

type Story = StoryObj<typeof META>

const chooseNextRank: Story['play'] = async ({
  args: { accessibleLabel, onRankChange },
  canvas,
  userEvent,
}) => {
  await userEvent.tab()
  await expect(
    canvas.getByRole('slider', { name: accessibleLabel }),
  ).toHaveFocus()

  await userEvent.keyboard('{ArrowRight}')

  await expect(onRankChange).toHaveBeenCalledWith(3)
}

export const RangSuivant: Story = { play: chooseNextRank }
