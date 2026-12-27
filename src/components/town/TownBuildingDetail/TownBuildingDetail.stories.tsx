import { fn } from 'storybook/test'
import { TownBuildingDetail } from './TownBuildingDetail'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Détail de construction',
  component: TownBuildingDetail,
  args: {
    title: 'Citadelle',
    artworkUrl: undefined,
    effects: ['Renforce les défenses de la ville.'],
    effectsHeading: 'Effets selon la variante',
    benefit: {
      kind: 'growth',
      label: 'Croissance de base des créatures',
      amount: '+50 %',
    },
    benefitHeading: 'Après construction',
    blocker: {
      kind: 'prerequisite',
      instruction: 'Construis d’abord',
      buildingName: 'Fort',
    },
    paintCanvas: fn(),
  },
} satisfies Meta<typeof TownBuildingDetail>

export default META

type Story = StoryObj<typeof META>

export const Prerequis: Story = {}
