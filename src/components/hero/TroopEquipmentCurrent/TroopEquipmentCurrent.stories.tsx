import { TroopEquipmentCurrent } from './TroopEquipmentCurrent'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { TroopEquipmentCurrentView } from './TroopEquipmentCurrent.types'

const VIEW: TroopEquipmentCurrentView = {
  name: 'Archer',
  stats: 'ATK 4 · DEF 2 · PV 10 · VIT 4',
  emptyInstruction: 'Aucun objet équipé. Un objet par troupe.',
  equippedObject: {
    name: 'Bannière',
    description: 'Améliore le moral.',
    icon: 2,
    removeLabel: 'Remettre dans le sac',
    removeDisabled: false,
  },
}

function getSnapshot(): TroopEquipmentCurrentView {
  return VIEW
}

function unsubscribe(): void {}

function subscribe(): () => void {
  return unsubscribe
}

const META = {
  title: 'Héros/Équipement actuel de la troupe',
  component: TroopEquipmentCurrent,
  args: { store: { getSnapshot, subscribe } },
} satisfies Meta<typeof TroopEquipmentCurrent>

export default META

type Story = StoryObj<typeof META>

export const ObjetEquipe: Story = {}
