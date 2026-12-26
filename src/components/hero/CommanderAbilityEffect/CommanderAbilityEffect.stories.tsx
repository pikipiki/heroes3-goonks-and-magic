import { expect } from 'storybook/test'
import { CommanderAbilityEffect } from './CommanderAbilityEffect'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Effet de capacité du commandant',
  component: CommanderAbilityEffect,
  args: { effect: 'Attaque +1.\nDéfense +1.' },
} satisfies Meta<typeof CommanderAbilityEffect>

export default META

type Story = StoryObj<typeof META>

const showEffect: Story['play'] = async ({ args: { effect }, canvas }) => {
  const paragraph = canvas.getByRole('paragraph')

  await expect(paragraph).toBeVisible()
  await expect(paragraph.textContent).toBe(effect)
}

export const MultilineEffect: Story = { play: showEffect }

export const EmptyEffect: Story = {
  args: { effect: '' },
  play: showEffect,
}
