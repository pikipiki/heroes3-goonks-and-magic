import { expect } from 'storybook/test'
import { TavernRumor } from './TavernRumor'
import type { Meta, StoryObj } from '@storybook/react-vite'

const RUMOR = 'Des gobelins gardent la route près des ruines.'

const meta = {
  title: 'Ville/Rumeur de la taverne',
  component: TavernRumor,
  args: { title: 'Rumeur', rumor: RUMOR },
} satisfies Meta<typeof TavernRumor>

export default meta

type Story = StoryObj<typeof meta>

const readRumor: Story['play'] = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Rumeur' }))

  await expect(await canvas.findByText(RUMOR)).toBeVisible()
}

export const Fermee: Story = {}

export const Ouverte: Story = { play: readRumor }
