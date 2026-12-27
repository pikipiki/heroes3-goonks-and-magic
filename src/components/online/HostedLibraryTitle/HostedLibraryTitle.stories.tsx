import { HostedLibraryTitle } from './HostedLibraryTitle'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'En ligne/Titre de la bibliothèque hébergée',
  component: HostedLibraryTitle,
  args: { label: 'Mes parties' },
} satisfies Meta<typeof HostedLibraryTitle>

export default META

type Story = StoryObj<typeof META>

export const Bibliotheque: Story = {}
