import { expect, fn } from 'storybook/test'
import { CreatureRankViewTabs } from './CreatureRankViewTabs'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Créatures/Onglets de vue du rang',
  component: CreatureRankViewTabs,
  args: {
    integrated: false,
    selectedView: 'detail',
    label: 'Vue des gains de rang',
    detailLabel: 'Détail',
    radarLabel: '5 forces',
    onSelect: fn(),
  },
} satisfies Meta<typeof CreatureRankViewTabs>

export default META

type Story = StoryObj<typeof META>

const selectRadar: Story['play'] = async ({
  args: { onSelect },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('tab', { name: '5 forces' }))

  await expect(onSelect).toHaveBeenCalledOnce()
  await expect(onSelect).toHaveBeenCalledWith('radar')
}

export const Onglets: Story = { play: selectRadar }
