import { TownBuildingDock } from './TownBuildingDock'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Actions de construction',
  component: TownBuildingDock,
  args: {
    backLabel: 'Retour',
    action: { kind: 'construction', label: 'Construire', disabled: false },
    cost: [{ resourceKey: 'gold', amount: '2 500', label: 'Or' }],
    costLabel: 'Coût de construction',
  },
} satisfies Meta<typeof TownBuildingDock>

export default META

type Story = StoryObj<typeof META>

export const Construire: Story = {}
