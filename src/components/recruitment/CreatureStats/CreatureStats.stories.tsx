import { expect } from 'storybook/test'
import { CreatureStats } from './CreatureStats'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Recrutement/Caractéristiques',
  component: CreatureStats,
  args: {
    stats: [
      { name: 'Attaque', short: 'Att.', value: '4' },
      { name: 'Défense', short: 'Déf.', value: '5' },
    ],
  },
} satisfies Meta<typeof CreatureStats>

export default meta

type Story = StoryObj<typeof meta>

const readStats: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getAllByRole('term')).toHaveLength(2)
  await expect(canvas.getByText('Att.')).toHaveAttribute('title', 'Attaque')
  await expect(canvas.getByText('Déf.')).toHaveAttribute('title', 'Défense')
  await expect(canvas.getByText('4')).toHaveRole('definition')
  await expect(canvas.getByText('5')).toHaveRole('definition')
}

export const AttaqueEtDefense: Story = { play: readStats }
