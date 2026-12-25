import { expect } from 'storybook/test'
import { KingdomRankings } from './KingdomRankings'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Guilde/Classements',
  component: KingdomRankings,
  args: {
    label: 'Classements des royaumes',
    heading: 'Royaumes',
    unknownLabel: 'Inconnu',
    rankings: {
      kingdoms: [
        { color: 0, name: 'Rouge', code: 'Rg' },
        { color: 1, name: 'Bleu', code: 'Bl' },
      ],
      lines: [
        { label: 'Villes', ranks: [1, 2] },
        { label: 'Or', ranks: [1, null] },
      ],
    },
  },
} satisfies Meta<typeof KingdomRankings>

export default meta

type Story = StoryObj<typeof meta>

const readRanks: Story['play'] = async ({ args: { label }, canvas }) => {
  await expect(canvas.getByRole('table', { name: label })).toBeInTheDocument()
  await expect(canvas.getAllByRole('cell')).toHaveLength(4)
  await expect(canvas.getByLabelText('Inconnu')).toHaveTextContent('?')
}

export const DeuxRoyaumes: Story = { play: readRanks }
