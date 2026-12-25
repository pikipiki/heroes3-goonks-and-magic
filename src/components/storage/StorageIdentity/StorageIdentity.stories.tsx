import { expect } from 'storybook/test'
import { StorageIdentity } from './StorageIdentity'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Stockage/Adresse du jeu',
  component: StorageIdentity,
  args: {
    name: 'HEROES GOONK',
    place: 'Stocké sur cet appareil dans ton navigateur',
    hostname: 'exemple.github.io',
  },
} satisfies Meta<typeof StorageIdentity>

export default meta

type Story = StoryObj<typeof meta>

const findAddress: Story['play'] = async ({ args: { hostname }, canvas }) => {
  await expect(canvas.getByText(hostname)).toBeVisible()
}

export const Adresse: Story = { play: findAddress }
