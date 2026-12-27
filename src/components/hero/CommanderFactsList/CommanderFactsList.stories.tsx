import { CommanderFactsList } from './CommanderFactsList'

import type { Meta, StoryObj } from '@storybook/react-vite'

const FACTS = (
  <>
    <dt>Attaque</dt>
    <dd>12</dd>
    <dt>Défense</dt>
    <dd>8</dd>
  </>
)

const META = {
  title: 'Héros/Faits du commandant',
  component: CommanderFactsList,
  args: { children: FACTS },
} satisfies Meta<typeof CommanderFactsList>

export default META

type Story = StoryObj<typeof META>

export const FaitsDuCommandant: Story = {}
