import { HeroRosterScrollButton } from './HeroRosterScrollButton'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Défilement de la liste',
  component: HeroRosterScrollButton,
  args: {
    label: 'Héros précédents',
    direction: -1,
    disabled: false,
  },
} satisfies Meta<typeof HeroRosterScrollButton>

export default META

type Story = StoryObj<typeof META>

export const Precedent: Story = {}
export const Suivant: Story = {
  args: { label: 'Héros suivants', direction: 1 },
}
export const Desactive: Story = {
  args: { disabled: true },
}
