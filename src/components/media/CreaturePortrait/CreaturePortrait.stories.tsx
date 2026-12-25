import { expect } from 'storybook/test'
import { CreaturePortrait } from './CreaturePortrait'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Images/Portrait de créature',
  component: CreaturePortrait,
  args: { creatureId: 12, label: 'Ange' },
} satisfies Meta<typeof CreaturePortrait>

export default meta

type Story = StoryObj<typeof meta>

const findPortrait: Story['play'] = async ({ args: { label }, canvas }) => {
  await expect(canvas.getByRole('img', { name: label })).toBeInTheDocument()
}

const findNoPortrait: Story['play'] = async ({ canvas }) => {
  await expect(canvas.queryByRole('img')).not.toBeInTheDocument()
}

export const Connu: Story = { play: findPortrait }

export const Inconnu: Story = {
  args: { creatureId: undefined },
  play: findNoPortrait,
}
