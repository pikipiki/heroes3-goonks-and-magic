import { expect } from 'storybook/test'
import { CommanderSkillRank } from './CommanderSkillRank'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Rang de compétence du commandant',
  component: CommanderSkillRank,
  args: {
    value: 3,
    maximum: 6,
    label: 'Attaque : 3/6',
  },
} satisfies Meta<typeof CommanderSkillRank>

export default META

type Story = StoryObj<typeof META>

const showRank: Story['play'] = async ({ args: { label }, canvas }) => {
  const indicator = canvas.getByRole('img', { name: label })

  await expect(indicator).toBeInTheDocument()
}

export const RangOrdinaire: Story = { play: showRank }

export const MaximumBorneBas: Story = {
  args: { value: 4, maximum: 0, label: 'Défense : 1/1' },
  play: showRank,
}

export const MaximumBorneHaut: Story = {
  args: { value: 14, maximum: 14, label: 'Vitesse : 10/10' },
  play: showRank,
}

export const ValeurNegative: Story = {
  args: { value: -2, maximum: 5, label: 'Magie : 0/5' },
  play: showRank,
}
