import { CommanderFactsList } from '../CommanderFactsList/CommanderFactsList'
import { CommanderFactRow } from './CommanderFactRow'

import type { Decorator, Meta, StoryObj } from '@storybook/react-vite'

function withFactsList(
  StoryPreview: Parameters<Decorator>[0],
): ReturnType<Decorator> {
  return (
    <CommanderFactsList>
      <StoryPreview />
    </CommanderFactsList>
  )
}

const META = {
  title: 'Héros/Ligne de caractéristique',
  component: CommanderFactRow,
  decorators: [withFactsList],
  args: { label: 'Attaque', value: '3', shortLabel: 'Att' },
} satisfies Meta<typeof CommanderFactRow>

export default META

type Story = StoryObj<typeof META>

export const AvecLibelleCourt: Story = {}

export const SansLibelleCourt: Story = {
  args: { label: 'Santé', value: '12', shortLabel: undefined },
}
