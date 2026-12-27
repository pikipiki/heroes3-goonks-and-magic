import { HeroCampaignEffects } from './HeroCampaignEffects'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  component: HeroCampaignEffects,
} satisfies Meta<typeof HeroCampaignEffects>

export default META

export const Default: StoryObj<typeof HeroCampaignEffects> = {
  args: {
    title: 'Effets de campagne',
    effects: [
      { key: 'attack', label: 'Attaque +1' },
      { key: 'defense', label: 'Défense +1' },
    ],
  },
}
