import { TroopEquipmentStats } from './TroopEquipmentStats'

import type { Meta, StoryObj } from '@storybook/react-vite'

const STATS = ['ATK 12 · DEF 8 · HP 40 · SPD 5', 'Magic damage −20%'].join('\n')

const META = {
  title: 'Héros/Statistiques d’équipement',
  component: TroopEquipmentStats,
  args: { stats: STATS },
} satisfies Meta<typeof TroopEquipmentStats>

export default META

type Story = StoryObj<typeof META>

export const Statistiques: Story = {}
