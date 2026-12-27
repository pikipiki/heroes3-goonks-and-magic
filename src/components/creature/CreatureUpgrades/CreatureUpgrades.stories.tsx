import { fn } from 'storybook/test'

import { CreatureUpgrades } from './CreatureUpgrades'

import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  component: CreatureUpgrades,
  args: {
    heading: 'Upgrade this stack',
    totalCost: 'Total cost',
    options: [
      {
        identifier: 2,
        unitLabel: 'Halberdier × 12',
        accessibleLabel: 'Upgrade to Halberdier',
        caption: 'Upgrade',
        unavailable: false,
        portrait: {
          kind: 'canvas',
          creatureId: '2',
          creatureKey: '',
          label: 'Halberdier',
        },
        prices: [{ name: 'Gold', picture: '', amount: '300' }],
      },
    ],
    paintCanvas: fn(),
  },
} satisfies Meta<typeof CreatureUpgrades>

export default meta

export const Default: StoryObj<typeof meta> = {}
