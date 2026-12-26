import { expect, fn } from 'storybook/test'
import { CommanderTreeChoice } from './CommanderTreeChoice'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Arbre du commandant/Choix',
  component: CommanderTreeChoice,
  args: {
    choiceId: 7,
    label: 'Choisir cette capacité',
    selected: false,
    onChoose: fn(),
  },
} satisfies Meta<typeof CommanderTreeChoice>

export default META

type Story = StoryObj<typeof META>

const chooseAbility: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  const choiceButton = canvas.getByRole('button', {
    name: 'Choisir cette capacité',
  })

  await userEvent.click(choiceButton)

  await expect(onChoose).toHaveBeenCalledWith(7)
}

export const Choice: Story = { play: chooseAbility }
