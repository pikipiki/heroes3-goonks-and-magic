import { expect } from 'storybook/test'
import { HostedLibraryEmpty } from './HostedLibraryEmpty'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'En ligne/Bibliothèque hébergée vide',
  component: HostedLibraryEmpty,
  args: { message: 'Aucune partie mémorisée sur cet appareil.' },
} satisfies Meta<typeof HostedLibraryEmpty>

export default META

type Story = StoryObj<typeof META>

const displayMessage: Story['play'] = async ({ args: { message }, canvas }) => {
  await expect(canvas.getByText(message)).toBeInTheDocument()
}

export const EmptyLibrary: Story = { play: displayMessage }
