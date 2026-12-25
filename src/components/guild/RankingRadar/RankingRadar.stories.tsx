import { expect, fn } from 'storybook/test'
import { RankingRadar } from './RankingRadar'
import type { Meta, StoryObj } from '@storybook/react-vite'

const eraseRadar = fn()

const meta = {
  title: 'Guilde/Radar',
  component: RankingRadar,
  args: {
    model: { metrics: [], series: [] },
    describedBy: 'resume',
    draw: fn(() => eraseRadar),
  },
} satisfies Meta<typeof RankingRadar>

export default meta

type Story = StoryObj<typeof meta>

const drawOnce: Story['play'] = async ({ args: { draw, model } }) => {
  await expect(draw).toHaveBeenCalledWith(expect.any(HTMLElement), model)
}

export const Dessine: Story = { play: drawOnce }
