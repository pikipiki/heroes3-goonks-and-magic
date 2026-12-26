import { expect } from 'storybook/test'
import { TownBuildingEffect } from './TownBuildingEffect'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Effet du bâtiment',
  component: TownBuildingEffect,
  args: { description: 'Recrute des créatures' },
} satisfies Meta<typeof TownBuildingEffect>

export default META

type Story = StoryObj<typeof META>

const displayEffect: Story['play'] = async ({
  args: { description },
  canvas,
}) => {
  const paragraph = canvas.getByRole('paragraph')

  await expect(paragraph).toHaveTextContent(description)
  await expect(paragraph).toBeVisible()
}

export const Effet: Story = { play: displayEffect }
