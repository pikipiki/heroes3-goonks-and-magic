import { expect } from 'storybook/test'
import { ResultSide } from './ResultSide'
import type { Meta, StoryObj } from '@storybook/react-vite'

const labels = {
  outcome: 'Vaincu',
  losses: 'Pertes du défenseur',
  noLosses: 'Aucune perte',
}

const meta = {
  title: 'Combat/Camp du résultat',
  component: ResultSide,
  args: { place: 1, side: { name: 'Orrin', winner: false }, labels },
} satisfies Meta<typeof ResultSide>

export default meta

type Story = StoryObj<typeof meta>

const findNoLoss: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText(labels.noLosses)).toBeVisible()
}

const findLoss: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText('−3')).toBeVisible()
  await expect(canvas.queryByText(labels.noLosses)).not.toBeInTheDocument()
}

export const SansPerte: Story = { play: findNoLoss }

export const AvecPertes: Story = {
  args: {
    side: {
      name: 'Orrin',
      winner: false,
      losses: [{ id: 0, name: 'Piquier', count: 3 }],
    },
  },
  play: findLoss,
}
