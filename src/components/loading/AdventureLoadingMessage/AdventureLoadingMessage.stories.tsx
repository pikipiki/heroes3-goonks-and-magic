import { AdventureLoadingMessage } from './AdventureLoadingMessage'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Chargement/Message d’aventure',
  component: AdventureLoadingMessage,
  args: { message: 'Chargement de l’aventure…' },
} satisfies Meta<typeof AdventureLoadingMessage>

export default META

type Story = StoryObj<typeof META>

export const Message: Story = {}
