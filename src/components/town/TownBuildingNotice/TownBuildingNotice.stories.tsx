import { expect } from 'storybook/test'
import { TownBuildingNotice } from './TownBuildingNotice'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Avis de construction',
  component: TownBuildingNotice,
  args: { message: 'Aucun bâtiment dans cette catégorie.' },
} satisfies Meta<typeof TownBuildingNotice>

export default META

type Story = StoryObj<typeof META>

const showNotice: Story['play'] = async ({ args: { message }, canvas }) => {
  const notice = canvas.getByText(message)

  await expect(notice.textContent).toBe(message)
}

export const Avis: Story = { play: showNotice }
