import { expect, fn } from 'storybook/test'
import { CreaturePortrait } from './CreaturePortrait'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Créatures/Portrait du moteur',
  component: CreaturePortrait,
  args: {
    portrait: {
      kind: 'canvas',
      creatureId: '4',
      creatureKey: '',
      label: 'Archer',
    },
    paintCanvas: fn(),
  },
} satisfies Meta<typeof CreaturePortrait>

export default meta
type Story = StoryObj<typeof meta>

const verifyPortrait: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('img', { name: 'Archer' })).toBeVisible()
}

export const Portrait: Story = { play: verifyPortrait }
