import { TroopEquipmentEmpty } from './TroopEquipmentEmpty'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Équipement vide',
  component: TroopEquipmentEmpty,
  args: { instruction: 'Aucun objet équipé pour cette troupe.' },
} satisfies Meta<typeof TroopEquipmentEmpty>

export default META

type Story = StoryObj<typeof META>

export const Vide: Story = {}
