import { CreatureInspectionDescription } from './CreatureInspectionDescription'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Creature/CreatureInspectionDescription',
  component: CreatureInspectionDescription,
} satisfies Meta<typeof CreatureInspectionDescription>

export default META

type Story = StoryObj<typeof META>

export const Default: Story = {
  args: {
    rows: [],
    description: 'A sturdy creature.',
    abilityHeading: 'Abilities',
    emptyAbilityLabel: 'No abilities.',
    abilities: [],
    spells: null,
  },
}
