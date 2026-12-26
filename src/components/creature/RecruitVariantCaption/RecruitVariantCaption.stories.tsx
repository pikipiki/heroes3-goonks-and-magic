import { expect } from 'storybook/test'
import { RecruitVariantCaption } from './RecruitVariantCaption'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Créatures/Légende de variante',
  component: RecruitVariantCaption,
  args: { creatureName: 'Gobelin', rankLabel: 'II' },
} satisfies Meta<typeof RecruitVariantCaption>

export default META

type Story = StoryObj<typeof META>

const showRank: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText('Gobelin')).toBeTruthy()
  await expect(canvas.getByText('II')).toBeTruthy()
}

const hideRank: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText('Gobelin')).toBeTruthy()
  await expect(canvas.queryByText('II')).toBeNull()
}

export const AvecRang: Story = { play: showRank }

export const SansRang: Story = {
  args: { rankLabel: undefined },
  play: hideRank,
}
