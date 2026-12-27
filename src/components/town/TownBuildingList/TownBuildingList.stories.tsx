import { expect, fn } from 'storybook/test'
import { TownBuildingList } from './TownBuildingList'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Liste de construction',
  component: TownBuildingList,
  args: {
    available: {
      label: 'Disponibles maintenant',
      buildings: [
        {
          buildingId: 7,
          name: 'Hôtel de ville',
          summary: 'Augmente le revenu quotidien.',
          artworkUrl: undefined,
          caption: '',
          cost: [{ resourceKey: 'gold', amount: '2 500', label: 'Or' }],
        },
      ],
    },
    groups: [
      {
        label: 'Recrutement',
        buildings: [
          {
            buildingId: 8,
            name: 'Archerie',
            summary: 'Permet de recruter des archers.',
            artworkUrl: undefined,
            caption: 'Requis · Caserne',
            cost: [],
          },
        ],
      },
    ],
    emptyNotice: '',
    turnNotice: '',
    lock: { label: 'À débloquer', amount: 1, open: false },
    onLockChange: fn(),
  },
} satisfies Meta<typeof TownBuildingList>

export default META

type Story = StoryObj<typeof META>

const revealLockedBuilding: Story['play'] = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: /À débloquer/u }))

  await expect(canvas.getByRole('button', { name: /Archerie/u })).toBeVisible()
}

export const Chantiers: Story = { play: revealLockedBuilding }
