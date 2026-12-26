import { expect, fn } from 'storybook/test'
import { TownBuildingTile } from './TownBuildingTile'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Carte de bâtiment',
  component: TownBuildingTile,
  args: {
    buildingId: 7,
    name: 'Hôtel de ville',
    summary: 'Réduit le coût des constructions.',
    artwork: <span>🏰</span>,
    caption: <small>Bâti</small>,
    onSelect: fn(),
  },
} satisfies Meta<typeof TownBuildingTile>

export default META

type Story = StoryObj<typeof META>

const selectBuilding: Story['play'] = async ({
  args: { buildingId, onSelect },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: /Hôtel de ville/u }))

  await expect(onSelect).toHaveBeenCalledWith(buildingId)
}

export const Carte: Story = { play: selectBuilding }
