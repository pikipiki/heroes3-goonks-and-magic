import { TroopEquipmentOfferCopy } from './TroopEquipmentOfferCopy'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Offre d’équipement de troupe',
  component: TroopEquipmentOfferCopy,
  args: {
    label: 'Bannière de troupe',
    description:
      'Renforce les statistiques de la troupe de 10 % pendant un tour.',
  },
} satisfies Meta<typeof TroopEquipmentOfferCopy>

export default META

type Story = StoryObj<typeof META>

export const Exemple: Story = {}
