import { expect } from 'storybook/test'
import { LossRow } from './LossRow'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Combat/Pertes d’une créature',
  component: LossRow,
  args: { loss: { id: 0, name: 'Piquier', count: 3 } },
} satisfies Meta<typeof LossRow>

export default meta

type Story = StoryObj<typeof meta>

const findCount: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText('−3')).toBeVisible()
}

export const Pertes: Story = { play: findCount }
